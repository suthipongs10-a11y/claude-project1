// บัญชีผู้เล่น (window.ACC): ชื่อผู้ใช้กับรหัสผ่าน เซฟทุกตอนขึ้นบัญชีเอง เปิดต่อเครื่องไหนก็ได้ · แบบและเหตุผลใน CLAUDE.md หัวข้อ "บัญชีผู้เล่น"
// ทำงานเฉพาะลิงก์จริง (*.workers.dev) หรือ localhost / 127.0.0.1 ที่ใส่ ?fbtest=1
// รหัสผ่านไม่ออกจากเครื่อง: ส่งเฉพาะกุญแจที่คำนวณจากรหัสผ่าน (PBKDF2) เซิร์ฟเวอร์แฮชซ้ำกับเกลือก่อนเก็บ
// เครื่อง: dormcase_acc {n ชื่อ, t ตั๋ว} · dormcase_accm {n, k:{คีย์:[รุ่นในบัญชี, แฮชของค่าที่ตรงกับบัญชีล่าสุด]}}
(function(){
  var H=location.hostname,ON=/^https?:$/.test(location.protocol)&&!!(window.crypto&&crypto.subtle)&&(/\.workers\.dev$/.test(H)||(/^(localhost|127\.0\.0\.1)$/.test(H)&&/[?&]fbtest=1/.test(location.search)));
  var AK='dormcase_acc',MK='dormcase_accm',EVERY=25000,LOCAL=/^dormcase(_(acc|accm|iab|mute|calm|supd|sup_ck|probe)|[a-z0-9_]*_rw)$/,SAVE=/^(dormcase2|dormcase_s\d+|dormcase_sf\d+)$/;
  var raw=function(k){try{return localStorage.getItem(k)}catch(e){return null}},J=function(s){try{return JSON.parse(s||'null')}catch(e){return null}},get=function(k){return J(raw(k))};
  var put=function(k,v){try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v))}catch(e){}};
  var esc=function(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
  var me=function(){var a=get(AK);return ON&&a&&typeof a.t==='string'&&typeof a.n==='string'?a:null};
  var meta=function(){var m=get(MK),a=me();return m&&a&&m.n===a.n&&m.k&&typeof m.k==='object'?m:{n:a?a.n:'',k:{}}};
  function hash(s){if(s==null)return '-';var a=0x811c9dc5,b=5381;for(var i=0;i<s.length;i++){var c=s.charCodeAt(i);a=Math.imul(a^c,0x01000193);b=(Math.imul(b,33)+c)|0}return (a>>>0).toString(36)+'.'+(b>>>0).toString(36)+'.'+s.length}
  function keys(){var a=[];try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&/^dormcase[a-z0-9_]{0,32}$/.test(k)&&!LOCAL.test(k))a.push(k)}}catch(e){}return a.sort()}
  function dirty(m){var out=[],ks=keys();ks.forEach(function(k){var v=raw(k),x=m.k[k];if(!x||x[1]!==hash(v))out.push({k:k,v:v,r:x?x[0]:0})});
    Object.keys(m.k).forEach(function(k){if(ks.indexOf(k)<0&&m.k[k][1]!=='-')out.push({k:k,v:null,r:m.k[k][0]})});return out}
  function req(o,opt){opt=opt||{};var c=window.AbortController?new AbortController():null,t=c&&setTimeout(function(){c.abort()},opt.ms||12000);
    return fetch('/api/acc',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(o),keepalive:!!opt.keep,signal:c?c.signal:undefined}).then(function(r){return r.json()}).then(function(j){clearTimeout(t);return j&&typeof j==='object'?j:{ok:false,why:'server'}},function(){clearTimeout(t);return {ok:false,why:'net'}})}
  // ---------- ชื่อและรหัสผ่าน (Worker ตรวจชื่อด้วยกฎเดียวกัน) ----------
  var norm=function(s){return String(s||'').normalize('NFC').trim().toLowerCase()},okName=function(n){return /^[a-z0-9\u0E01-\u0E3A\u0E40-\u0E4E_.-]{3,20}$/.test(n)};
  var WEAK=/^(.)\1+$|^(0?12345\d*|654321|password|qwerty|abc123|111222|112233)$/i;
  function derive(n,p){var E=new TextEncoder();return crypto.subtle.importKey('raw',E.encode(p),'PBKDF2',false,['deriveBits']).then(function(k){return crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:E.encode('dormcase|'+n),iterations:210000},k,256)}).then(function(b){return Array.from(new Uint8Array(b)).map(function(x){return x.toString(16).padStart(2,'0')}).join('')})}
  // ---------- รวมเซฟสองที่ ----------
  var arr=function(x){return Array.isArray(x)?x:[]},uni=function(a,b){return Array.from(new Set(arr(a).concat(arr(b))))};
  function started(k,s){s=J(s);if(!s||typeof s!=='object')return false;if(/_sf\d/.test(k))return s.ph!=='intro';return s.v===2&&s.phase!=='intro'&&(s.day>1||s.slot>0||s.hr>0||arr(s.clues).length>0||s.phase==='end')}
  // คืนค่าที่จะใช้ หรือ undefined ถ้าต้องถามผู้เล่น · l = ในเครื่อง r = ในบัญชี
  function merge(k,l,r){if(l===r)return l;if(l==null)return r;if(r==null)return l;var a=J(l),b=J(r);
    if(/_(ends|goats)$/.test(k))return JSON.stringify(uni(b,a));
    if(/_mem$/.test(k)&&a&&b)return JSON.stringify({clues:uni(b.clues,a.clues),best:Math.max(a.best||0,b.best||0),runs:Math.max(a.runs||0,b.runs||0)});
    if(/_arcs$/.test(k)&&a&&b){var o={};uni(Object.keys(b),Object.keys(a)).forEach(function(w){var x=a[w]||{},y=b[w]||{};o[w]={m:1,b:Math.max(x.b||0,y.b||0),done:x.done||y.done?1:0}});return JSON.stringify(o)}
    if(k==='dormcase_ach'&&a&&b)return JSON.stringify(Object.assign({},a,b));
    if(k==='dormcase_sup'&&a&&b){var q={ok:2,new:1,no:0};return (q[a.s]||0)>(q[b.s]||0)?l:r}
    if(SAVE.test(k)){var x=started(k,l),y=started(k,r);if(!x)return r;if(!y)return l;return undefined}
    return r}
  // ---------- ซิงก์ ----------
  var busy=null,asking=false,lastAt=0,state='idle',uidOld='';
  function setState(s){state=s;var e=document.getElementById('accst');if(e)e.textContent=stText();btnText()}
  function stText(){return state==='net'?'ยังไม่ได้ต่อเน็ต เซฟอยู่ในเครื่องนี้ก่อน จะส่งขึ้นบัญชีเองเมื่อต่อได้':state==='busy'?'กำลังส่งเซฟขึ้นบัญชี':state==='full'?'บัญชีนี้เก็บเซฟเพิ่มไม่ได้ เซฟยังอยู่ในเครื่องนี้ แจ้งทีมงานได้ที่เมนู':lastAt?'เซฟล่าสุดขึ้นบัญชีแล้ว '+new Date(lastAt).toLocaleTimeString('th-TH',{hour:'2-digit',minute:'2-digit'})+' น.':'เซฟขึ้นบัญชีเองระหว่างเล่น'}
  // คืน {ok, changed} · changed = มีเซฟจากบัญชีเขียนลงเครื่องแล้ว ต้องเปิดเกมใหม่
  function sync(opt){opt=opt||{};var a=me();if(!a||asking)return Promise.resolve({ok:false});if(busy)return opt.again?busy.then(function(){return sync(opt)}):busy;
    var m=meta(),d=dirty(m),have={};Object.keys(m.k).forEach(function(k){have[k]=m.k[k][0]});
    if(opt.push&&!d.length)return Promise.resolve({ok:true});
    // ก้อนใหญ่ส่งทีละส่วน
    var part=[],size=0;for(var i=0;i<d.length;i++){var n=(d[i].v||'').length*3;if(part.length&&size+n>1200000)break;part.push(d[i]);size+=n}
    setState('busy');
    busy=req({a:'sync',n:a.n,t:a.t,have:have,put:part},{keep:!!opt.keep&&size<50000}).then(function(r){busy=null;var now=me();if(!now||now.t!==a.t)return {ok:false};
      if(!r.ok){if(r.why==='auth'){put(AK,null);setState('idle');toast('บัญชีออกจากระบบแล้ว เซฟยังอยู่ในเครื่องนี้ เข้าสู่ระบบใหม่เพื่อเก็บต่อ');return {ok:false,why:'auth'}}setState(r.why==='full'?'full':'net');return {ok:false,why:r.why}}
      m=meta();part.forEach(function(p){if(r.ok2&&r.ok2[p.k])m.k[p.k]=[r.ok2[p.k],hash(p.v)]});
      var ask=[],changed=false;(r.ch||[]).forEach(function(c){if(LOCAL.test(c.k)||!/^dormcase[a-z0-9_]{0,32}$/.test(c.k))return;var l=raw(c.k),x=m.k[c.k],isDirty=x?x[1]!==hash(l):l!=null;
        var v=isDirty?merge(c.k,l,c.v):c.v;if(v===undefined){ask.push(c);return}
        if(v!==l){if(c.k==='dormcase_uid')uidOld=l||'';put(c.k,v);changed=true}m.k[c.k]=[c.r,hash(c.v)]});
      put(MK,m);lastAt=Date.now();setState('idle');if(uidOld)rebind();
      if(ask.length)return choose(ask).then(function(ch){return {ok:true,changed:changed||ch,asked:true}});
      if(d.length>part.length)return sync(opt).then(function(z){return {ok:z.ok,changed:changed||z.changed}});
      return {ok:true,changed:changed}});
    return busy}
  // รหัสเครื่องเปลี่ยนตามบัญชี: ผูกรหัสผู้สนับสนุนของเครื่องนี้กับรหัสเครื่องใหม่ (เสียที่ว่างไปหนึ่งเครื่อง)
  function rebind(){uidOld='';var s=get('dormcase_sup'),u=raw('dormcase_uid');if(!s||!s.c||!u)return;try{fetch('/api/sup',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({a:'code',u:u,c:s.c})}).catch(function(){})}catch(e){}}
  // ---------- เลือกเซฟเมื่อสองที่ไม่ตรงกัน ----------
  function label(k){var sf=/_sf(\d+)$/.exec(k);if(sf)return 'แฟ้มลับที่ '+sf[1];var C=window.CASES||{};for(var i in C)if(C[i].save===k)return C[i].season+' '+C[i].title;return 'เซฟเกม'}
  function desc(k,v){var s=J(v)||{},n=arr(s.clues).length;if(/_sf\d/.test(k))return (s.ph==='end'?'เล่นจบแล้ว':'เล่นค้างอยู่')+' · หลักฐาน '+n+' ชิ้น';
    var t=s.lp?new Date(s.lp).toLocaleString('th-TH',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+' น.':'';
    return (s.phase==='end'?'เล่นจบแล้ว':s.hr>0?'ผ่านไป '+(+s.hr||0)+' ชั่วโมง':'วันที่ '+(+s.day||1))+' · หลักฐาน '+n+' ชิ้น'+(t?' · เล่นล่าสุด '+t:'')}
  function choose(list){asking=true;var ch=false;return new Promise(function(done){var i=0;(function next(){if(i>=list.length){asking=false;close();sync({push:1});return done(ch)}
      var c=list[i],l=raw(c.k);V={v:'pick',c:c,l:l,i:i,n:list.length,go:function(which){var m=meta();if(which==='acc'){put(c.k,c.v);ch=true}m.k[c.k]=[c.r,hash(c.v)];put(MK,m);i++;next()}};draw()})()})}
  // ---------- เปิดเกมใหม่จากเซฟที่เพิ่งได้ ----------
  function reopen(){if(window.NOSTORE){try{window.SF&&SF.on&&SF.close();window.__game&&__game.reboot()}catch(e){}}else location.reload()}
  // ---------- หน้าต่างบัญชี ----------
  var V=null,E={n:'',err:'',load:false},box=null,lastFocus=null;
  function draw(){if(!V){if(box){box.remove();box=null;if(lastFocus&&lastFocus.isConnected)lastFocus.focus()}return}
    if(!box){lastFocus=document.activeElement;box=document.createElement('div');box.id='accbox';document.body.appendChild(box)}
    var v=V.v,h='',B=function(a,t,s,c,x){return '<button type="button" class="act '+(c||'')+'" data-acct="'+a+'" '+(x||'')+'>'+t+(s?'<small>'+s+'</small>':'')+'</button>'};
    var F=function(id,lb,type,ac,ph,val){return '<label class="fbh" for="acc_'+id+'">'+lb+'</label><input class="fbin" id="acc_'+id+'" name="'+id+'" type="'+type+'" autocomplete="'+ac+'" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="'+(type==='password'?72:id==='rc'?24:20)+'" placeholder="'+(ph||'')+'" value="'+esc(val||'')+'">'};
    var err='<p class="accerr" role="alert">'+esc(E.err)+'</p>',go=function(t){return '<button type="submit" class="act primary" '+(E.load?'disabled':'')+' style="justify-content:center">'+(E.load?'รอสักครู่':t)+'</button>'};
    var P='<label class="accshow"><input type="checkbox" data-acct="show"> แสดงรหัสผ่าน</label>',tabs='<div class="lbtabs"><button type="button" class="lbtab '+(v==='reg'?'on':'')+'" data-acct="reg">สร้างบัญชี</button><button type="button" class="lbtab '+(v==='login'?'on':'')+'" data-acct="login">เข้าสู่ระบบ</button></div>';
    if(v==='reg')h='<h2>เก็บเซฟไว้กับบัญชี</h2><p>เล่นค้างไว้แล้วกลับมาต่อได้ ทั้งเครื่องนี้และเครื่องอื่น เซฟที่มีอยู่ตอนนี้จะขึ้นบัญชีให้ด้วย</p>'+tabs+'<form>'+F('n','ชื่อผู้ใช้','text','username','ไทยหรืออังกฤษ 3–20 ตัว ไม่เว้นวรรค',E.n)+F('p','รหัสผ่าน','password','new-password','อย่างน้อย 6 ตัว')+P+'<p class="fbnote">ไม่ต้องใช้อีเมลหรือเบอร์โทร และอย่าใช้รหัสผ่านเดียวกับเฟซบุ๊กหรือธนาคาร</p>'+err+go('สร้างบัญชี')+'</form>';
    else if(v==='login')h='<h2>เข้าสู่ระบบ</h2>'+tabs+'<form>'+F('n','ชื่อผู้ใช้','text','username','',E.n)+F('p','รหัสผ่าน','password','current-password')+P+err+go('เข้าสู่ระบบ')+'</form><button type="button" class="lnk" data-acct="forgot">ลืมรหัสผ่าน</button>';
    else if(v==='forgot')h='<h2>ตั้งรหัสผ่านใหม่</h2><p>ใช้รหัสกู้บัญชีที่ได้ตอนสร้างบัญชี ขึ้นต้นด้วย GK</p><form>'+F('n','ชื่อผู้ใช้','text','username','',E.n)+F('rc','รหัสกู้บัญชี','text','off','GK-XXXX-XXXX-XXXX')+F('p','รหัสผ่านใหม่','password','new-password','อย่างน้อย 6 ตัว')+P+'<p class="fbnote">ถ้าไม่มีรหัสกู้บัญชี ทีมงานเปิดบัญชีให้ไม่ได้ เพราะไม่มีข้อมูลยืนยันว่าใครเป็นเจ้าของ</p>'+err+go('ตั้งรหัสผ่านใหม่')+'</form><button type="button" class="lnk" data-acct="login">กลับ</button>';
    else if(v==='code')h='<h2>'+esc(V.t)+'</h2><p>เก็บรหัสกู้บัญชีนี้ไว้ <b>ใช้ตั้งรหัสผ่านใหม่เมื่อลืม</b> แคปหน้าจอหรือคัดลอกเก็บไว้ได้เลย รหัสนี้แสดงครั้งเดียว</p><div class="acccode">'+esc(V.rc)+'</div>'+B('copy','คัดลอกรหัส')+B('codeok','เก็บแล้ว เล่นต่อ','','primary');
    else if(v==='me')h='<h2>บัญชีของคุณ</h2><p class="accname">'+esc((me()||{}).n)+'</p><p id="accst" class="fbnote">'+esc(stText())+'</p>'+err+B('now','ส่งเซฟขึ้นบัญชีเดี๋ยวนี้','ปกติเกมส่งให้เองทุกครึ่งนาที')+B('out','ออกจากระบบ','เซฟอยู่ในบัญชี เครื่องนี้จะว่าง')+B('newrc','ขอรหัสกู้บัญชีใหม่','รหัสเดิมจะใช้ไม่ได้')+'<button type="button" class="lnk" data-acct="del">ลบบัญชีนี้</button>';
    else if(v==='pass')h='<h2>'+(V.do==='del'?'ลบบัญชี':'ขอรหัสกู้บัญชีใหม่')+'</h2><p>'+(V.do==='del'?'เซฟที่เก็บในบัญชีจะถูกลบถาวร เซฟในเครื่องนี้ยังอยู่':'ใส่รหัสผ่านเพื่อยืนยันว่าเป็นคุณ')+'</p><form><input type="text" name="n" autocomplete="username" value="'+esc((me()||{}).n)+'" hidden>'+F('p','รหัสผ่าน','password','current-password')+P+err+go(V.do==='del'?'ลบบัญชีถาวร':'ขอรหัสใหม่')+'</form><button type="button" class="lnk" data-acct="me">กลับ</button>';
    else if(v==='other')h='<h2>เครื่องนี้มีเซฟของบัญชีอื่น</h2><p>เซฟในเครื่องเป็นของบัญชี <b>'+esc(V.old)+'</b> ถ้าไปต่อ เครื่องนี้จะเปลี่ยนไปใช้เซฟของ <b>'+esc(V.n)+'</b> ส่วนที่ยังไม่ได้ส่งขึ้นบัญชีเดิมจะหาย</p>'+B('otherok','ไปต่อ','','primary')+B('close','ยกเลิก');
    else if(v==='pick'){h='<h2>เลือกเซฟที่จะเล่นต่อ</h2><p>'+esc(label(V.c.k))+' มีเซฟสองอันที่ไม่ตรงกัน'+(V.n>1?' ('+(V.i+1)+'/'+V.n+')':'')+' อันที่ไม่เลือกจะถูกแทนที่ ส่วนตอนจบที่เคยได้รวมกันให้แล้ว</p>'+B('pickacc','เซฟในบัญชี',esc(desc(V.c.k,V.c.v)))+B('picklocal','เซฟในเครื่องนี้',esc(desc(V.c.k,V.l)))}
    else h='<p class="accwait">กำลังโหลดเซฟจากบัญชี</p>'+(V.skip?B('skip','เล่นไปก่อน','ใช้เซฟในเครื่องนี้'):'');
    var hard=/^(pick|wait|code)$/.test(v);box.innerHTML='<div class="accin" role="dialog" aria-modal="true" aria-label="บัญชีผู้เล่น">'+(hard?'':'<button type="button" class="accx" data-acct="close" aria-label="ปิด">ปิด</button>')+h+'</div>'}
  function close(){V=null;E={n:'',err:'',load:false};draw();btnText()}
  function show(v,x){V=Object.assign({v:v},x||{});E.err='';E.load=false;draw();var i=box.querySelector('input:not([hidden])');if(i&&matchMedia('(pointer:fine)').matches)i.focus()}
  function toast(t){var e=document.getElementById('achtoast');if(!e)return;e.textContent=t;e.className='achtoast on';setTimeout(function(){e.className='achtoast'},4200)}
  function btnText(){var b=document.getElementById('acct');if(!b)return;b.hidden=!ON;var a=me();b.textContent=a?'บัญชี':'เข้าสู่ระบบ';b.classList.toggle('warn',!!a&&(state==='net'||state==='full'))}
  var WHY={taken:'มีคนใช้ชื่อนี้แล้ว ถ้าเป็นของคุณ ให้กดเข้าสู่ระบบ',name:'ชื่อผู้ใช้ใช้ได้เฉพาะไทย อังกฤษ ตัวเลข . _ - ยาว 3–20 ตัว ไม่เว้นวรรค',bad:'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง',rate:'ลองหลายครั้งเกินไป รอสัก 15 นาทีแล้วลองใหม่',net:'ต่อเซิร์ฟเวอร์ไม่ได้ ตรวจเน็ตแล้วลองอีกครั้ง',server:'เซิร์ฟเวอร์ขัดข้อง ลองอีกครั้งในอีกสักครู่'};
  var fail=function(w,alt){E.load=false;E.err=alt||WHY[w]||WHY.server;draw()};
  function clearLocal(){keys().forEach(function(k){put(k,null)});put(MK,null);put('dormcase_supd',null);put('dormcase_sup_ck',null)}
  function enter(n,r,after){put(AK,{n:n,t:r.t});var m=get(MK);if(!m||m.n!==n)put(MK,{n:n,k:{}});btnText();V={v:'wait'};draw();
    return sync({again:1}).then(function(z){if(!z.ok&&z.why!=='auth')toast('เข้าสู่ระบบแล้ว แต่ยังโหลดเซฟไม่ได้ จะลองใหม่ให้เอง');after(z)})}
  function finish(z){close();if(z&&z.changed)reopen();else{toast('เข้าสู่ระบบแล้ว');try{window.__game&&__game.render()}catch(e){}}}
  function submit(f){if(E.load)return;var v=V.v,val=function(k){var i=f.querySelector('[name='+k+']');return i?i.value:''},a=me(),n=v==='pass'?a&&a.n:norm(val('n')),p=val('p');
    if(!n){E.n='';return fail('','ใส่ชื่อผู้ใช้ก่อน')}E.n=n;
    if(!okName(n))return fail(v==='login'?'bad':'name');
    if(v==='reg'||v==='forgot'){if(p.length<6)return fail('','รหัสผ่านต้องยาวอย่างน้อย 6 ตัว');if(WEAK.test(p)||norm(p)===n)return fail('','รหัสผ่านนี้เดาง่ายเกินไป ลองแบบอื่น')}
    if(!p)return fail('','ใส่รหัสผ่านก่อน');
    var rc=val('rc'),what=V.do;E.err='';E.load=true;draw();
    derive(n,p).then(function(k){
      if(v==='reg')return req({a:'reg',n:n,k:k}).then(function(r){if(!r.ok)return fail(r.why);put(MK,null);return enter(n,r,function(z){V={v:'code',t:'สร้างบัญชีแล้ว',rc:r.rc,z:z};draw()})});
      if(v==='login')return req({a:'login',n:n,k:k}).then(function(r){if(!r.ok)return fail(r.why);var m=get(MK);
        if(m&&m.n&&m.n!==n&&keys().some(function(x){return SAVE.test(x)&&started(x,raw(x))})){V={v:'other',old:m.n,n:n,go:function(){clearLocal();enter(n,r,finish)}};E.load=false;draw();return}
        if(m&&m.n&&m.n!==n)clearLocal();return enter(n,r,finish)});
      if(v==='forgot')return req({a:'recover',n:n,k:k,rc:rc}).then(function(r){if(!r.ok)return fail(r.why,r.why==='bad'?'ชื่อผู้ใช้หรือรหัสกู้บัญชีไม่ถูกต้อง':'');return enter(n,r,function(z){V={v:'code',t:'ตั้งรหัสผ่านใหม่แล้ว',rc:r.rc,z:z};draw()})});
      if(v==='pass')return req({a:what,n:n,t:a.t,k:k}).then(function(r){if(!r.ok)return fail(r.why,r.why==='bad'?'รหัสผ่านไม่ถูกต้อง':'');
        if(what==='del'){put(AK,null);put(MK,null);close();toast('ลบบัญชีแล้ว เซฟในเครื่องนี้ยังอยู่');return}V={v:'code',t:'รหัสกู้บัญชีใหม่',rc:r.rc};E.load=false;draw()});
    }).catch(function(){fail('server')})}
  function logout(){var a=me();if(!a)return close();E.err='';V={v:'wait'};draw();sync({again:1}).then(function(z){if(!me())return close();
      if(!z.ok||dirty(meta()).length){V={v:'me'};E.err='ยังส่งเซฟขึ้นบัญชีไม่ครบ ต่อเน็ตแล้วลองอีกครั้ง เซฟจะได้ไม่หาย';draw();return}
      req({a:'logout',n:a.n,t:a.t}).then(function(){put(AK,null);clearLocal();try{sessionStorage.removeItem('dormcase_sfon')}catch(e){}V=null;draw();reopen()})})}
  document.addEventListener('click',function(e){var b=e.target&&e.target.closest&&e.target.closest('[data-acct]');if(!b)return;var a=b.getAttribute('data-acct');
    if(a==='show'){var i=box&&box.querySelector('#acc_p');if(i)i.type=b.checked?'text':'password';e.stopPropagation();return}
    e.stopPropagation();e.preventDefault();try{SFX.unlock();SFX.play('click')}catch(x){}
    var n=box&&box.querySelector('#acc_n');if(n)E.n=n.value;
    if(a==='open')show(me()?'me':b.getAttribute('data-v')||(get('dormcase_accm')?'login':'reg'));
    else if(/^(reg|login|forgot|me)$/.test(a))show(a);else if(a==='close')close();else if(a==='del'||a==='newrc')show('pass',{do:a});
    else if(a==='copy'){var t=V.rc,done=function(){b.textContent='คัดลอกแล้ว'};navigator.clipboard?navigator.clipboard.writeText(t).then(done,function(){b.textContent='คัดลอกไม่ได้ แคปหน้าจอแทน'}):b.textContent='คัดลอกไม่ได้ แคปหน้าจอแทน'}
    else if(a==='codeok')finish(V.z);else if(a==='now'){b.disabled=true;sync({again:1}).then(function(z){if(z.changed)return reopen();if(V&&V.v==='me')draw()})}
    else if(a==='out')logout();else if(a==='otherok')V.go();else if(a==='pickacc')V.go('acc');else if(a==='picklocal')V.go('local');else if(a==='skip'&&V.skip)V.skip()},true);
  document.addEventListener('submit',function(e){if(box&&box.contains(e.target)){e.preventDefault();submit(e.target)}},true);
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&V&&!/^(pick|wait|code)$/.test(V.v))close()});
  // ---------- ระหว่างเล่น ----------
  function tick(o){if(!me()||V&&V.v!=='me')return;sync(o).then(function(z){if(z.changed){toast('โหลดเซฟล่าสุดจากบัญชีแล้ว');reopen()}})}
  setInterval(function(){if(!document.hidden)tick({push:1})},EVERY);
  document.addEventListener('visibilitychange',function(){document.hidden?tick({push:1,keep:1}):tick({})});
  window.addEventListener('pagehide',function(){tick({push:1,keep:1})});window.addEventListener('online',function(){tick({})});
  window.addEventListener('storage',function(e){if(e.key===AK)btnText()});
  function init(){btnText();if(!me())return;var over=false;V={v:'wait',skip:function(){over=true;close()}};draw();var t=setTimeout(function(){if(!over){over=true;if(V&&V.v==='wait')close()}},4000);
    sync({}).then(function(z){clearTimeout(t);if(V&&V.v==='wait')close();over=true;if(z.changed)reopen()})}
  window.ACC={on:ON,me:me,open:show,sync:sync,_t:{merge:merge,dirty:function(){return dirty(meta())}},
    // บนหน้าแรกและหน้าเล่นต่อ · ยังไม่มีบัญชีเท่านั้น
    line:function(){if(me())return '';if(!ON)return window.NOSTORE?'<p class="accwarn">เบราว์เซอร์นี้ไม่ยอมให้เกมเก็บเซฟ ปิดหน้านี้แล้วเซฟจะหาย</p>':'';
      return (window.NOSTORE?'<p class="accwarn">เบราว์เซอร์นี้ไม่ยอมให้เกมเก็บเซฟ ปิดหน้านี้แล้วเซฟจะหาย สร้างบัญชีไว้จะเล่นต่อได้</p>':'')+'<div class="btns" style="margin-top:10px"><button class="act" data-acct="open">เข้าสู่ระบบ หรือสร้างบัญชี<small>เซฟไม่หาย เล่นต่อเครื่องไหนก็ได้</small></button></div>'}};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
