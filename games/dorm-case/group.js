// กลุ่มคนเล่น: ชวนผู้เล่นที่ชอบเกมเข้ากลุ่ม (ข่าวตอนใหม่ โหวตเรื่องที่อยากเล่น คุยคดี) ตั้งค่าใน config.js ด้วย window.GROUP
// ไม่ได้ตั้ง (null) หรือค่าผิด: ไม่มีอะไรเกี่ยวกับกลุ่มขึ้นเลย GRP.on=false · รับ https: เท่านั้น ไม่เกินสองกลุ่ม kind: facebook | line | other
// ที่ที่ขึ้น (where ใช้นับสถิติ dcStat('grp',where+'.'+kind) ตอนกดเข้ากลุ่ม · where+'.copy' ตอนกดคัดลอกลิงก์ไลน์):
//  end   การ์ดบนหน้าตอนจบ ตอนจบดี: ต่อจากการ์ดตอนต่อไป (slot top) · ตอนจบอื่น: ต่อจากการ์ดให้คะแนน (slot low)
//  rate  หน้าขอบคุณของการ์ดให้คะแนนเมื่อแตะ ชอบ หรือ ชอบมาก (เฉพาะเมื่อบนจอยังไม่มีการ์ดกลุ่มด้านบน การ์ด low ถูกรวมเข้ามาแทน หน้าละครั้งเดียว)
//  close การ์ดปิดเรื่องหลัก (K.closing ตอนที่ 10) ต่อจากปุ่มเลี้ยงกาแฟ ตอนนี้จึงไม่มีการ์ดแยก
//  menu  ปุ่ม "กลุ่มคนเล่น" ในเมนูเลือกตอน เปิดแผ่นเล็ก
// กดเข้ากลุ่มแล้วจำใน dormcase_grp: การ์ดบนหน้าตอนจบครั้งต่อไปเหลือบรรทัดเดียว "อยู่ในกลุ่มแล้ว ขอบคุณครับ" ลิงก์ยังกดได้ แผ่นในเมนูเต็มเหมือนเดิม
// game.js เรียก GRP.menuBtn() GRP.endCard(slot) GRP.closeHtml() GRP.body(sheet) · feedback.js เรียก GRP.afterRate(ep,r) GRP.rateHtml(ep)
// ลิงก์เปิดแท็บใหม่ (target=_blank rel=noopener) ปุ่มคัดลอกจัดการที่นี่ก่อนตัวจัดการคลิกของเกม
(function(){
  var KINDS={facebook:{l:'เข้ากลุ่มเฟซบุ๊ก',s:'เปิดกลุ่มในเฟซบุ๊ก · ใช้บัญชีที่มีอยู่',m:'เฟซบุ๊ก'},
    line:{l:'เข้าโอเพนแชตไลน์',s:'เปิดในแอปไลน์ · ตั้งชื่อในห้องเองได้',m:'ไลน์'},
    other:{l:'เข้ากลุ่ม',s:'เปิดลิงก์กลุ่ม · ไม่ต้องสมัครอะไรเพิ่ม',m:'กลุ่ม'}};
  var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
  // ตรวจค่าจาก config.js: วัตถุเดียวหรืออาร์เรย์ ใช้ได้ไม่เกินสองกลุ่ม ลิงก์ต้องเป็น https: ที่อ่านได้ ค่าอื่นทิ้ง
  function parse(v){var a=Array.isArray(v)?v:v&&typeof v==='object'?[v]:[],out=[];
    for(var i=0;i<a.length&&out.length<2;i++){var g=a[i];if(!g||typeof g!=='object'||typeof g.url!=='string')continue;var u;
      try{u=new URL(g.url.trim())}catch(e){continue}if(u.protocol!=='https:'||!u.hostname)continue;
      out.push({url:u.href,kind:KINDS.hasOwnProperty(g.kind)?g.kind:'other',name:typeof g.name==='string'?g.name.trim().slice(0,60):''})}
    return out}
  var G=[];try{G=parse(window.GROUP)}catch(e){G=[]}
  var ON=G.length>0,rated={};
  // หน้าตอนจบที่หน้าขอบคุณรับการชวนไปแล้ว: จำตอนกับตอนจบรอบนั้น (วัตถุ S.end) เล่นใหม่แล้วจบอีกครั้งเริ่มนับใหม่
  var endObj=function(){var g=window.__game;return g&&g.S?g.S.end:null};
  var took=function(e){var x=rated[e];return !!x&&x===endObj()};
  var LSg=function(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
  var joined=function(){return !!LSg('dormcase_grp')};
  var ep=function(){return (window.CASE||{}).id||''};
  var WHAT='ข่าวตอนใหม่ โหวตเรื่องที่อยากเล่น คุยคดีกับคนเล่นด้วยกัน';
  var names=function(){var n=[];G.forEach(function(g){if(g.name&&n.indexOf(g.name)<0)n.push(g.name)});return n.length?'<p class="grpname">ชื่อกลุ่ม: '+n.map(function(x){return '<b>'+esc(x)+'</b>'}).join(' · ')+'</p>':''};
  var FBI='<svg class="grpico" viewBox="0 0 24 24" aria-hidden="true"><path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.413c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.971H15.83c-1.491 0-1.956.93-1.956 1.886v2.264h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"/></svg>';
  var ICO={facebook:FBI};
  var link=function(g,i,w){var k=KINDS[g.kind],ic=ICO[g.kind]||'';return '<a class="act grpgo grp-'+g.kind+'" href="'+esc(g.url)+'" target="_blank" rel="noopener" data-grp="'+i+'" data-w="'+w+'">'+(ic?'<span class="grpl">'+ic+k.l+'</span>':k.l)+'<small>'+k.s+'</small></a>'};
  var links=function(w){return G.map(function(g,i){return link(g,i,w)}).join('')};
  // ลิงก์โอเพนแชตในเบราว์เซอร์ของแอปเฟซบุ๊กอาจเปิดไลน์ไม่ขึ้น: บอกวิธีและมีปุ่มคัดลอก
  var lineHelp=function(w){var i=-1;G.forEach(function(g,j){if(i<0&&g.kind==='line')i=j});if(i<0)return '';
    return '<p class="grphelp">ถ้าเปิดไม่ขึ้น กดค้างที่ปุ่มแล้วคัดลอกลิงก์ไปเปิดในไลน์</p><div class="btns"><button type="button" class="act" data-grpcopy="'+i+'" data-w="'+w+'">คัดลอกลิงก์โอเพนแชต<small>ไว้วางเปิดในไลน์</small></button></div>'};
  var full=function(w){return '<div class="btns">'+links(w)+'</div>'+lineHelp(w)};
  // บรรทัดเงียบหลังเคยกดเข้ากลุ่ม: ลิงก์ยังอยู่ ชื่อสั้นตามชนิด
  var quiet=function(w,slot){return '<p class="grpq"'+(slot?' data-grpslot="'+slot+'"':'')+'><span>อยู่ในกลุ่มแล้ว ขอบคุณครับ</span><span class="grpqa">'+G.map(function(g,i){return '<a class="grpmini" href="'+esc(g.url)+'" target="_blank" rel="noopener" data-grp="'+i+'" data-w="'+w+'">เปิด'+KINDS[g.kind].m+'</a>'}).join('')+'</span></p>'};
  // การ์ดบนหน้าตอนจบ: slot top (ตอนจบดี ต่อจากการ์ดตอนต่อไป) หรือ low (ต่อจากการ์ดให้คะแนน หายไปเมื่อหน้าขอบคุณรับไปแล้ว)
  function endCard(slot){if(!ON)return '';slot=slot==='low'?'low':'top';if(slot==='low'&&took(ep()))return '';if(joined())return quiet('end',slot);
    return '<div class="card grpend" id="grpend" data-grpslot="'+slot+'"><span class="stampmark">กลุ่มคนเล่น</span><h2>อยากรู้ก่อนใครว่าตอนใหม่มาเมื่อไร</h2><p>มีกลุ่มของทีมงานแล้ว รวมคนเล่นทุกเกมที่ทีมทำ ในกลุ่มมี'+WHAT+'</p>'+names()+full('end')+'</div>'}
  function closeHtml(){if(!ON)return '';return joined()?quiet('close'):'<div class="grpclose"><p class="grpclosep">อยากรู้ก่อนใครว่าตอนพิเศษมาเมื่อไร มาอยู่ในกลุ่มคนเล่นด้วยกัน '+WHAT+'</p>'+full('close')+'</div>'}
  // หลังแตะ ชอบ / ชอบมาก บนการ์ดให้คะแนน: ถ้าบนจอยังไม่มีการ์ดกลุ่มด้านบน ย้ายการ์ด low มาไว้ในหน้าขอบคุณ (จอไม่กระโดดเพราะการ์ดที่ลบอยู่ด้านล่าง)
  function afterRate(e,r){if(!ON||!e||r<3)return false;var m=document.getElementById('main');
    if(m&&m.querySelector('[data-grpslot=top],[data-grp][data-w=close]'))return false;rated[e]=endObj()||1;
    var low=m&&m.querySelector('[data-grpslot=low]');if(low)low.remove();return true}
  function rateHtml(e){if(!ON||!took(e))return '';return joined()?quiet('rate'):'<div class="grprate"><p>ขอบคุณที่ชอบครับ มาอยู่ในกลุ่มคนเล่นด้วยกันไหม '+WHAT+'</p>'+full('rate')+'</div>'}
  function menuBtn(){return ON?'<button class="act" data-a="sheet" data-s="grp" data-w="menu">กลุ่มคนเล่น<small>ข่าวตอนใหม่ โหวตเรื่องที่อยากเล่น · เปิดลิงก์กลุ่ม</small></button>':''}
  function body(){if(!ON)return '';return '<div class="grpx" id="grpx"><p class="grpintro">กลุ่มของทีมงาน รวมคนเล่นทุกเกมที่ทีมทำ มี'+WHAT+' ทีมงานบอกข่าวตอนใหม่ในกลุ่มก่อนที่อื่น</p>'+names()+
    (joined()?'<p class="grpnote">คุณเคยกดเข้ากลุ่มจากเครื่องนี้แล้ว ขอบคุณครับ</p>':'')+full('menu')+'</div>'}
  var stat=function(d){try{window.dcStat&&window.dcStat('grp',d)}catch(e){}};
  function copy(t){return new Promise(function(res){var old=function(){try{var ta=document.createElement('textarea');ta.value=t;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;top:0;left:0;opacity:0';
        document.body.appendChild(ta);ta.select();ta.setSelectionRange(0,t.length);var ok=document.execCommand('copy');ta.remove();res(!!ok)}catch(e){res(false)}};
      try{if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(function(){res(true)},old);else old()}catch(e){old()}})}
  document.addEventListener('click',function(e){if(!ON)return;var t=e.target;if(!t||!t.closest)return;
    var a=t.closest('a[data-grp]');if(a){var g=G[+a.dataset.grp];if(!g)return;stat((a.dataset.w||'')+'.'+g.kind);
      try{var o=LSg('dormcase_grp')||{};o.k=o.k||[];if(o.k.indexOf(g.kind)<0)o.k.push(g.kind);o.t=o.t||Date.now();localStorage.setItem('dormcase_grp',JSON.stringify(o))}catch(x){}return}
    var b=t.closest('[data-grpcopy]');if(!b)return;e.stopPropagation();e.preventDefault();var c=G[+b.dataset.grpcopy];if(!c)return;
    try{window.SFX&&SFX.unlock();window.SFX&&SFX.play('click')}catch(x){}stat((b.dataset.w||'')+'.copy');
    copy(c.url).then(function(ok){var s=b.querySelector('small');if(s)s.textContent=ok?'คัดลอกแล้ว':'คัดลอกไม่ได้ ลิงก์คือ '+c.url;b.classList.toggle('done',ok)})},true);
  window.GRP={on:ON,list:G,title:'กลุ่มคนเล่น',parse:parse,joined:joined,menuBtn:menuBtn,endCard:endCard,closeHtml:closeHtml,afterRate:afterRate,rateHtml:rateHtml,body:body};
})();
