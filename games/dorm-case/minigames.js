// มินิเกมทุกแบบ ใช้ได้ทุกตอน: เอนจิน (game.js) เรียก MG.mount(el, spec, env) ดู SEASONS.md หัวข้อ "มินิเกม"
// spec = {type, title, intro?, cfg, seed, lvl(0-2 ตามค่าถูกจับตา), risk, skip:{l,c}, win:{c}, fail:{c}, who?, held:[{id,t,d}]}
// env = {done(r,info) r='win'|'fail'|'skip' info=ข้อมูลเสริมของแบบนั้น (ถอดรหัส: {hints}), sfx(name), scene(ctx,id,t,night)} · sp.hl ป้ายราคาคำใบ้ (ถอดรหัส)
// คืนตัวควบคุม {solve(stay), fail(stay), skip(), ok(), state()} ไว้ให้การทดสอบเล่นผ่านปุ่มจริง
// เวลาทุกอย่างคูณด้วย window.__mgT (ค่าเริ่มต้น 1) ให้การทดสอบเร่งเวลาได้
(function(){
const rng=seed=>{let s=seed>>>0;return()=>{let t=(s=(s+0x6D2B79F5)>>>0);t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}};
const TS=()=>+window.__mgT||1,now=()=>performance.now();
const esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const shuffle=(a,r)=>{for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const NAMES={lamp:'เรียงโคม',seal:'ทาบตรา',tree:'เรียงผังบ้าน',drum:'ตีกลองค่ำ',maze:'ทะลุไร่อ้อย',hush:'อย่าขยับ',beam:'พาแดด',reel:'ตัดต่อเบื้องหลัง',take:'เทียบเทก',face:'หน้าเดียวกัน',gap:'ข้ามรอยต่อ',berth:'จัดเตียง',shunt:'สับราง',punch:'ตรวจตั๋ว',wake:'ปลุกทั้งซอย',dunk:'ตวงน้ำ',stub:'ทาบต้นขั้ว',wire:'สายที่พันกัน',type:'เรียงพิมพ์',draft:'ถือเทียนหาลม',film:'ส่องกับเทียน',lock:'สะเดาะกุญแจ',tear:'ต่อกระดาษฉีก',cctv:'ไล่ภาพกล้องวงจรปิด',safe:'ถอดรหัสตู้เซฟ',talk:'ซักปากคำจับจังหวะ',feed:'จับข้อความที่ไหลผ่าน',sync:'เทียบเสียง',run:'วิ่งฝ่าฝน',line:'แผงรับสาย',splice:'หารอยต่อ',flow:'อายัดให้ทัน',knock:'เคาะตอบ',breath:'ลมหายใจที่ซ้ำ',hold:'ถือสายไว้',dig:'ล้างโคลน',shade:'จับเงา'};
const INSTR={lamp:'หย่อนก้อนกรวดระหว่างโคมสองดวงให้สลับที่กัน เรียงให้อ่านเป็นคำก่อนกรวดหมด ลมจะสลับคู่ที่สั่นให้เองเป็นระยะ',seal:'ลากหมุนแผ่นใสให้ทับตราเก่าพอดี แล้วแตะกลีบที่ไม่เหมือนกัน ถ้าไม่มีให้กดว่าเหมือนกันทุกเส้น',tree:'แตะชื่อ แล้วแตะที่ว่างในผัง วางให้ตรงกับคำบอกเล่าทุกข้อ แตะคำบอกเล่าเพื่อขีดฆ่าข้อที่ไม่เชื่อ รอบหลังมีหนึ่งข้อที่คนเล่าจำผิด',drum:'โคมลอยตามเชือกมาถึงห่วงเมื่อไร ตีด้วยมือที่โคมบอก โคมส้มมือซ้าย โคมขาวมือขวา รอบสุดท้ายลูกท้ายไม่มีโคมนำ',maze:'กดทิศหรือแตะข้างตัวเพื่อเดิน กดค้างเพื่อเดินต่อ ใบอ้อยหักสีซีดชี้ทางที่ถูก เจอคนเฝ้าไร่ให้รอเขาเดินกลับเข้าซอยก่อน',hush:'กดค้างเพื่อเดิน ปล่อยเพื่อหยุดนิ่ง เดินตอนไฟส่องไปทางอื่น หยุดก่อนที่มันจะหันมา แผ่นพื้นสีอ่อนจะลั่น',beam:'แตะกระจกเพื่อเอียง แตะอีกทีเอียงอีกข้าง แตะครั้งที่สามวางราบให้แสงผ่าน พาแสงไปให้ถึงมุมมืดทุกมุมก่อนแดดเลื่อน',reel:'แตะภาพเรียงจากเก่าไปใหม่ แล้วกดฉาย ของบางอย่างเปลี่ยนได้ทางเดียว ใช้มันบอกเวลา คนกับเก้าอี้ไม่บอกอะไร',take:'ดูเทกบน แล้วแตะของในเทกล่างที่ไม่ต่อกับเทกบน อะไรที่ผู้กำกับสั่งเปลี่ยนไม่นับว่าพลาด อย่าแตะ',face:'ดูรูปในบัตร แล้วแตะคนที่เป็นคนเดียวกัน ผม แว่น หนวดเปลี่ยนได้ หู คิ้ว จมูก ไฝ คางเปลี่ยนไม่ได้',gap:'รอให้แผ่นเหล็กสองข้างเสมอกันและชิดกัน เส้นเขียวขึ้นแล้วค่อยก้าว อย่าก้าวตอนไฟแดงบนราวติด',berth:'แตะคนแล้วแตะเตียงที่จะให้นอน แตะคนที่อยู่บนเตียงเพื่อย้าย ทุกคนต้องได้อย่างที่ขอ',shunt:'แตะตู้เพื่อเลือกจุดตัด ตู้นั้นกับทุกตู้ที่อยู่ท้ายจะหลุดออกมา แล้วแตะรางพัก แตะตู้ในรางพักเพื่อลากกลับมาต่อท้าย',punch:'ดูป้ายกติกา แล้วตัดสินตั๋วทีละใบว่าเก็บหรือปล่อยผ่าน',wake:'แตะเลือกบ้านเริ่ม แล้วกดเคาะประตู ไฟจะลามไปตามเส้นได้ไม่กี่ทอด ต้องติดครบทุกหลัง',dunk:'แตะหลอดเพื่อหย่อนห่อ แตะซ้ำเพื่อยกขึ้น จำว่าน้ำอยู่ขีดไหนก่อนหย่อน ห่อที่น้ำขึ้นน้อยที่สุดคือทอง',stub:'เลือกแบบที่ขอบต่อกันสนิททุกจุด แล้วกดทาบ',wire:'แตะที่เส้นเพื่อเลือก แล้วกดดึง ดึงได้เฉพาะเส้นที่ไม่มีเส้นอื่นพาดทับ ดึงจนถึงเส้นที่ผูกด้ายดำ',type:'แตะตัวตะกั่วที่กลับด้านทีละตัวตามลำดับ ให้พิมพ์ออกมาแล้วอ่านได้',shade:'ลากดวงไฟจนเงาบนผนังทับเส้นประพอดี แล้วค้างไว้จนวงเขียวเต็ม ไฟยิ่งใกล้ของ เงายิ่งใหญ่',draft:'ลากเทียนไปตามผนังช้า ๆ เปลวจะเอนเข้าหารอยรั่ว ยิ่งใกล้ยิ่งเอนแรง เจอแล้วค้างไว้จนวงเขียวเต็ม',film:'ลากเปลวเทียนไปหลังแผ่น หาของที่บอกทีละอย่าง เจอแล้วค้างไว้จนวงเขียวเต็ม ที่อื่นอย่าแช่นาน',dig:'ลากนิ้วฉีดน้ำล้างโคลนจนเห็นของข้างใต้ จุดที่มีวงแหวนเปราะ พอเห็นแล้วให้ย้ายมือ',hold:'กดค้างเพื่อพูด ปล่อยเพื่อฟัง ประคองเข็มให้อยู่ในแถบสว่าง',breath:'แตะตอนลมหายใจที่รูปเหมือนต้นแบบมาถึงเส้นกลาง อันไหนไม่เหมือนให้ปล่อยผ่าน',lock:'แตะ “ดันเดือย” ตอนเข็มอยู่ในช่องสีเขียว ให้ครบทุกเดือยก่อนคนเดินมาถึง',
 tear:'แตะชิ้นกระดาษสองชิ้นเพื่อสลับที่ จนตัวหนังสือต่อกันอ่านได้ทั้งแผ่น',
 cctv:'เลื่อนดูทีละภาพ แตะบอกภาพที่มีคน และภาพที่เวลากระโดดข้ามจากภาพก่อนหน้า',
 safe:'อ่านหลักฐานที่น่าเกี่ยว แล้วกดรหัสให้ถูกก่อนจำนวนครั้งจะหมด',
 feed:'แตะบรรทัดที่ใช่ก่อนเลื่อนพ้นจอ',sync:'เลือกแถบที่จังหวะตรงกับแถบบนทุกจังหวะ',run:'แตะซ้ายหรือขวาเพื่อเปลี่ยนเลน หลบของขวาง ไปให้ถึงก่อนหมดเวลา',
 line:'ถามให้ได้ข้อมูลครบทุกช่องก่อนเงินเดินถึงปลายทาง คำถามที่ไม่ช่วยอายัดจะเสียเวลา',splice:'แตะบนแถบเสียงเพื่อวางเส้น แล้วตัดตรงจุดที่เสียงพื้นหลังเปลี่ยนทันที',flow:'แตะบัญชีที่อยู่ปลายเส้นประ เพื่อวางตัวอายัดดักหน้าเงิน',
 knock:'จำจังหวะสั้นยาวที่เคาะมา แล้วเคาะตอบให้เหมือน หยุดมือเมื่อมีเงาคนเดินผ่าน',
 talk:'ดูท่าทางแล้วเลือกกดดัน ผ่อน หรือรอ กดดันผิดจังหวะ เขาจะปิดปาก'};
const WIN={lamp:'โคมเรียงกันจนอ่านได้',seal:'เห็นแล้วว่าตราต่างกันตรงไหน',tree:'ทุกคนอยู่ถูกที่แล้ว',drum:'เสียงกลองครบทุกลูก',maze:'พ้นไร่อ้อยแล้ว',hush:'ถึงประตูแล้ว ไม่มีใครได้ยินคุณ',beam:'แสงไปถึงทุกมุมแล้ว',reel:'ทุกม้วนเวลาเดินไปข้างหน้าอย่างเดียว',take:'จดครบ ไม่มีอะไรหลุดสมุดคุณ',face:'ทุกใบเทียบครบแล้ว',gap:'เท้าทั้งสองข้างอยู่บนตู้เดียวกันแล้ว',berth:'ไม่มีใครบ่นแล้ว',shunt:'ข้อต่อตัวสุดท้ายเข้าที่',punch:'เหลือแต่ใบที่ไม่เคยมีใครถือ',wake:'ไฟติดครบทุกหลัง',dunk:'น้ำไม่เคยโกหก',stub:'ต่อกันสนิททุกจุด',wire:'เส้นที่ผูกด้ายดำหลุดออกมา',type:'อ่านได้ทุกตัว',shade:'เงาทุกเงาทับเส้นประพอดี',draft:'ลมวิ่งผ่านได้แล้ว เปลวเทียนตั้งตรง',film:'เห็นครบทุกอย่างก่อนเทียนหมด',dig:'โคลนหลุดเป็นแผ่น ของข้างใต้ยังครบ',hold:'ยังไม่มีใครวางสาย',breath:'รูปเดียวกันทุกครั้ง ไม่มีใครหายใจแบบนี้ได้',knock:'จังหวะตรงกันทุกครั้ง ข้างล่างเคาะกลับมา',line:'ข้อมูลครบก่อนเงินออกจากมือ คำขออายัดถูกส่งไปแล้ว',splice:'แถบเสียงแยกออกจากกันเป็นท่อน',flow:'เงินส่วนใหญ่หยุดอยู่กลางทาง',feed:'เก็บได้ครบก่อนแชตดันหายไป',sync:'สองเสียงซ้อนกันพอดีทุกจังหวะ',run:'ไปถึงทันพอดี',lock:'เดือยตัวสุดท้ายเข้าที่ กลอนคลายออกโดยไม่มีเสียง',tear:'เศษกระดาษต่อกันเป็นแผ่นเดียว อ่านออกทุกบรรทัด',cctv:'คุณหยุดภาพไว้ตรงจุดที่ต้องการ แล้วจดเวลาไว้ทั้งสองจุด',safe:'ไฟเขียวขึ้น เสียงกลอนข้างในดังกริ๊ก',talk:'คุณรอจังหวะได้พอดี เขาเริ่มเล่าเอง'};
const FAIL={lamp:'โคมกระจายไปกับน้ำ',seal:'ขอบตราซ้อนกันจนเห็นเป็นสามวง',tree:'ผังเลอะจนไม่รู้ว่าใครเป็นใคร',drum:'จังหวะเพี้ยนไปหลายลูก นกบินออกจากหลังคาทั้งฝูง',maze:'โคมหมดน้ำมัน คุณเดินตามเสียงหมาออกมาที่เดิม',hush:'ไฟหยุดอยู่บนตัวคุณนานเกินไป',beam:'แดดเลื่อนพ้นช่องลมไปก่อน',reel:'ฟิล์มพันกันจนต้องสาวออกมาใหม่ทั้งม้วน',take:'ภาพวิ่งเลยไปแล้ว ต้องขอกรอใหม่',face:'มีคนถามว่ามองอะไร คุณรีบเก็บรูป',gap:'รถกระตุกแรงจนต้องหมอบลงกับพื้น',berth:'ทุกคนลุกมายืนในทางเดิน แล้วเริ่มจัดกันเอง',shunt:'อีกขบวนมาถึงก่อน',punch:'ตั๋วปนกันจนแยกไม่ออกแล้ว',wake:'ปลายซอยยังมืดอยู่',dunk:'น้ำหกจนขีดเริ่มต้นเพี้ยนไปหมดแล้ว',stub:'ขอบเริ่มยุ่ยจนเทียบไม่ได้แล้ว',wire:'สายรัดกันแน่นกว่าเดิม',type:'หมึกแห้งก่อนเรียงครบ',shade:'เงาไม่ยอมนิ่ง',draft:'เปลวเทียนเล็กลงจนเหลือแต่ไส้แดง ๆ',film:'ดูไม่ทัน เหลือแต่ความมืดกับกลิ่นไหม้',dig:'น้ำในถังหมดก่อนจะเห็นอะไรชัด',hold:'สายตัดไป เหลือแต่เสียงตู๊ด',breath:'เทปวนจบก่อนที่คุณจะแน่ใจ',knock:'ท่อเงียบไป ไม่มีใครเคาะตอบ',line:'เงินถูกส่งต่อไปแล้วก่อนข้อมูลครบ',splice:'ตัดผิดจุดจนต้องเริ่มฟังใหม่',flow:'เงินออกไปแล้วมากกว่าที่หยุดได้',feed:'แชตไหลเร็วเกินไป ข้อความหลุดไปหลายบรรทัด',sync:'เสียงหายไปก่อนเทียบเสร็จ',run:'หอบจนต้องหยุด เสียเวลาไปพอสมควร',lock:'เสียงฝีเท้ามาถึงหัวมุม คุณต้องดึงเหล็กออกแล้วเดินออกมาเฉยๆ',tear:'ลมจากพัดลมพัดเศษกระดาษกระจาย คุณเก็บคืนได้ แต่หมดเวลาช่วงนี้',cctv:'คุณกดผิดจนจอค้าง เครื่องบันทึกรีสตาร์ตตัวเอง ต้องกลับมาดูใหม่',safe:'เครื่องร้องปี๊ดยาวแล้วล็อกตัวเองชั่วคราว',talk:'เขากอดอก “ไม่พูดอะไรแล้ว” แล้วลุกออกไป'};
// ---------- เปลือกร่วม ----------
function shell(el,sp,body,extra){
  el.innerHTML=`<div class="mg mg-${sp.type}"><div class="mghead"><span>มินิเกม · ${esc((sp.cfg&&sp.cfg.kind)||NAMES[sp.type])}</span><b>${esc(sp.title)}</b></div>
  <p class="mgi">${esc(sp.intro||INSTR[sp.type])}</p>${extra||''}<p class="mgrisk">${esc(sp.risk)}</p>
  <div class="mgbody">${body}</div><div class="mgfoot"><button class="act mgskip" data-m="skip">${esc(sp.skip.l)}<small>${esc(sp.skip.c)}</small></button></div></div>`}
function timerBar(left,total,warn){const p=Math.max(0,left/total*100);return `<div class="mgtime ${p<30?'low':''}"><i style="width:${p.toFixed(1)}%"></i></div>${warn?`<p class="mgwarn">${esc(warn)}</p>`:''}`}
// ตัวควบคุมร่วม: จบเกม แสดงผล แล้วรอกด "ไปต่อ"
function base(el,sp,env){const c={over:null,stopped:false,el,
  end(r,extra){if(c.over)return;c.over=r;c.stopped=true;const box=el.querySelector('.mgbody'),f=el.querySelector('.mgfoot');if(f)f.remove();
    env.sfx(r==='win'?'clue':'bad');
    box.innerHTML=`<div class="mgres ${r}"><b>${r==='win'?'สำเร็จ':'พลาด'}</b>${extra||''}<p>${esc(r==='win'?((sp.cfg&&sp.cfg.winText)||WIN[sp.type]):((sp.cfg&&sp.cfg.failText)||FAIL[sp.type]))}</p><button class="act primary" data-m="ok">ไปต่อ<small>${esc(r==='win'?sp.win.c:sp.fail.c)}</small></button></div>`;
    const el2=el.querySelector('.mg');if(el2)el2.classList.add('done')},
  ok(){if(c.over&&!c.sent){c.sent=1;env.done(c.over,c.info?c.info():null)}},
  skip(){if(c.over||c.sent)return;c.stopped=true;c.sent=1;env.done('skip',c.info?c.info():null)}};
  el.addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b||b.disabled)return;const m=b.dataset.m;if(m==='skip')return c.skip();if(m==='ok')return c.ok();c.act&&c.act(m,b)});
  // วนเฟรม: หยุดเมื่อจบหรือกล่องหลุดจากหน้า
  c.loop=f=>{let last=now();const step=()=>{if(c.stopped||!el.isConnected)return;const t=now(),dt=Math.min(100,t-last)*TS();last=t;f(dt);requestAnimationFrame(step)};requestAnimationFrame(step)};
  return c}
const hidpi=(cv,w,h)=>{const d=Math.min(2,window.devicePixelRatio||1);cv.width=w*d;cv.height=h*d;const g=cv.getContext('2d');g.setTransform(d,0,0,d,0,0);return g};
const font=(px,kind)=>`${kind==='bold'?'600 ':''}${px}px ${kind==='mono'?'"IBM Plex Mono",ui-monospace,monospace':'"IBM Plex Sans Thai Looped","Noto Sans Thai",sans-serif'}`;
const seg=window.Intl&&Intl.Segmenter?new Intl.Segmenter('th',{granularity:'word'}):null;
function wrap(g,s,max){const ws=seg?[...seg.segment(s)].map(x=>x.segment):s.split(/(\s+)/),out=[];let line='';ws.forEach(w=>{if(g.measureText(line+w).width>max&&line.trim()){out.push(line.trim());line=w.trimStart()}else line+=w});if(line.trim())out.push(line.trim());return out}

// ---------- a) สะเดาะกุญแจ: เข็มแกว่งไปมา แตะตอนอยู่ในช่องเขียว ก่อนเวลาเดินถึง ----------
function lock(el,sp,env){const r=rng(sp.seed),L=sp.lvl,cf=sp.cfg||{},pins=(cf.pins||3)+(L>=1?1:0),total=((cf.time||30)-4*L)*1000;
  const zw=.2-.035*L,zones=[...Array(pins)].map(()=>{const a=.06+r()*(.88-zw);return[a,a+zw]}),spd=[...Array(pins)].map(()=>.45+r()*.3+.12*L);
  let pin=0,ph=r()*2,left=total,msg='',shakeT=0;const c=base(el,sp,env);
  shell(el,sp,`<canvas class="mgcv" aria-label="ตัวล็อกและเข็มวัดแรง"></canvas><div class="mgt"></div><p class="mgmsg" aria-live="polite"></p><button class="act primary mgbig" data-m="push">ดันเดือย<small>เดือยที่ ${pin+1}/${pins}</small></button>`);
  const cv=el.querySelector('.mgcv'),g=hidpi(cv,320,150),tb=el.querySelector('.mgt'),mm=el.querySelector('.mgmsg'),bt=el.querySelector('[data-m=push]');
  const pos=()=>{const x=((ph%2)+2)%2;return x<1?x:2-x},inZ=()=>{const p=pos(),z=zones[Math.min(pin,pins-1)];return p>=z[0]&&p<=z[1]};
  function draw(){g.clearRect(0,0,320,150);g.fillStyle='#0a1319';g.fillRect(0,0,320,150);
    // ตัวกุญแจ
    g.fillStyle='#a8823a';g.fillRect(40,18,240,70);g.fillStyle='#7a5c24';g.fillRect(40,62,240,26);g.fillStyle='#1b140a';g.fillRect(52,70,216,8);
    const sx=s=>60+s*(200/Math.max(1,pins-1));
    for(let i=0;i<pins;i++){const x=pins>1?sx(i):160,set=i<pin,cur=i===pin;const top=set?28:cur?34+Math.sin(ph*9)*2:40;
      g.fillStyle=set?'#6fb59a':cur?'#f2a541':'#5d6b73';g.fillRect(x-7,top,14,62-top+8);g.fillStyle='#1b140a';g.fillRect(x-7,46,14,2)}
    g.fillStyle='#efe4cc';g.font=font(11);g.fillText('แนวตัด',284,50);
    // เข็มวัดแรง
    const tx=20,tw=280,ty=108;g.fillStyle='#172a35';g.fillRect(tx,ty,tw,22);if(pin<pins){const z=zones[pin];g.fillStyle='#2f7a5c';g.fillRect(tx+z[0]*tw,ty,(z[1]-z[0])*tw,22)}
    const p=pos(),mx=tx+p*tw+(shakeT>0?Math.sin(shakeT/20)*3:0);g.fillStyle=inZ()?'#bfe8d6':'#efe4cc';g.fillRect(mx-2,ty-6,4,34);
    g.strokeStyle='#2b4553';g.strokeRect(tx+.5,ty+.5,tw-1,21)}
  function ui(){const sec=Math.ceil(left/1000/TS());tb.innerHTML=timerBar(left,total,left<total*.35?(cf.near||'เสียงฝีเท้าใกล้เข้ามา')+' · เหลือ '+Math.max(0,sec)+' วินาที':'เหลือ '+Math.max(0,sec)+' วินาที');mm.textContent=msg;if(bt)bt.querySelector('small').textContent='เดือยที่ '+Math.min(pin+1,pins)+'/'+pins}
  c.act=m=>{if(m!=='push'||c.over)return;if(inZ()){pin++;msg='กริ๊ก เดือยที่ '+pin+' เข้าที่';env.sfx('click');if(pin>=pins){draw();return c.end('win')}ph=r()*2}
    else{left-=2500;shakeT=300;msg='พลาด เหล็กครูดเสียงดัง เสียเวลาไปอีกนิด';env.sfx('bad')}ui();draw()};
  let k=0;c.loop(dt=>{left-=dt;ph+=dt/1000*spd[Math.min(pin,pins-1)];shakeT=Math.max(0,shakeT-dt);if(left<=0){left=0;ui();return c.end('fail')}draw();if(++k%6===0)ui()});ui();draw();
  c.state=()=>({type:'lock',pin,pins,pos:pos(),zone:zones[Math.min(pin,pins-1)],inZone:inZ(),left,over:c.over});
  c.solve=stay=>{while(!c.over){const z=zones[pin],t=(z[0]+z[1])/2;ph=t;c.act('push')}if(!stay)c.ok()};
  c.fail=stay=>{left=0;c.end('fail');if(!stay)c.ok()};
  return c}

// ---------- b) ต่อกระดาษฉีก: ชิ้นสลับที่ แตะสองชิ้นเพื่อสลับ ----------
function paper(cf,W,H){const cv=document.createElement('canvas'),g=hidpi(cv,W,H);
  g.fillStyle=cf.paper||'#f3ead3';g.fillRect(0,0,W,H);
  if(cf.style==='form'){g.strokeStyle='#9aa7b0';g.lineWidth=1;for(let y=48;y<H-10;y+=26){g.beginPath();g.moveTo(14,y+.5);g.lineTo(W-14,y+.5);g.stroke()}g.strokeRect(8.5,8.5,W-17,H-17)}
  else if(cf.style==='receipt'){g.fillStyle='#fbf8f0';g.fillRect(0,0,W,H)}
  else{g.strokeStyle='#bcd0dc';for(let y=40;y<H;y+=22){g.beginPath();g.moveTo(0,y+.5);g.lineTo(W,y+.5);g.stroke()}g.strokeStyle='#e2a0a0';g.beginPath();g.moveTo(26.5,0);g.lineTo(26.5,H);g.stroke()}
  let y=28;const x0=cf.style==='form'||cf.style==='receipt'?18:34,ink=cf.ink||'#1d2c5a';
  if(cf.head){g.fillStyle=cf.headInk||'#7a2b1f';g.font=font(15,'bold');wrap(g,cf.head,W-x0-14).forEach(l=>{g.fillText(l,x0,y);y+=20});y+=4}
  g.fillStyle=ink;(cf.lines||[]).forEach(s=>{const big=s[0]==='!';g.font=big?font(16,'bold'):font(cf.style==='receipt'?12.5:14,cf.style==='receipt'?'mono':'');wrap(g,big?s.slice(1):s,W-x0-14).forEach(l=>{g.fillText(l,x0,y);y+=cf.style==='receipt'?18:22})});
  if(cf.stamp){g.save();g.translate(W-70,Math.min(H-20,Math.max(y+6,H-40)));g.rotate(-.18);g.strokeStyle='#cf4a32';g.lineWidth=2.5;g.strokeRect(-48,-16,96,30);g.fillStyle='#cf4a32';g.font=font(13,'bold');g.textAlign='center';g.fillText(cf.stamp,0,4);g.restore()}
  return cv}
function tear(el,sp,env){const r=rng(sp.seed),L=sp.lvl,cf=sp.cfg||{},cols=(cf.cols||3)+(L>=2?1:0),rows=cf.rows||2,n=cols*rows,W=300,H=cf.h||200,total=((cf.time||55)-6*L)*1000;
  const pw=W/cols,ph=H/rows,src=paper(cf,W,H);
  // รอยฉีก: ค่าเยื้องของแต่ละรอยต่อ ใช้ร่วมกันระหว่างสองชิ้นข้างกัน
  const vs=[...Array(cols+1)].map(()=>[...Array(9)].map(()=>(r()-.5)*7)),hs=[...Array(rows+1)].map(()=>[...Array(9)].map(()=>(r()-.5)*7));
  let pos=[...Array(n).keys()];do{shuffle(pos,r)}while(pos.filter((p,i)=>p===i).length>1);
  let sel=null,left=total,msg='';const c=base(el,sp,env);
  shell(el,sp,`<div class="mgt"></div><div class="mgtear" style="grid-template-columns:repeat(${cols},1fr)">${pos.map((p,i)=>`<button class="mgpc" data-m="pc" data-i="${i}" aria-label="ชิ้นที่ ${i+1}"><canvas></canvas></button>`).join('')}</div><p class="mgmsg" aria-live="polite"></p>`);
  const tb=el.querySelector('.mgt'),mm=el.querySelector('.mgmsg'),btns=[...el.querySelectorAll('.mgpc')];
  function piece(cv,k){const g=hidpi(cv,pw,ph),cx=k%cols,cy=k/cols|0;g.drawImage(src,cx*pw*(src.width/W),cy*ph*(src.height/H),pw*(src.width/W),ph*(src.height/H),0,0,pw,ph);
    g.fillStyle='#0e1a22';const edge=(pts,side)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));side.forEach(([x,y])=>g.lineTo(x,y));g.closePath();g.fill()};
    // ขอบที่ไม่ใช่ขอบกระดาษจริงถูกฉีกเป็นฟันเลื่อย
    const seg9=(a,b,f)=>[...Array(9)].map((_,i)=>f(a+(b-a)*i/8,i));
    if(cx>0){const o=vs[cx];edge(seg9(0,ph,(y,i)=>[Math.max(0,o[i]+3),y]),[[0,ph],[0,0]])}
    if(cx<cols-1){const o=vs[cx+1];edge(seg9(0,ph,(y,i)=>[pw+Math.min(0,o[i]-3),y]),[[pw,ph],[pw,0]])}
    if(cy>0){const o=hs[cy];edge(seg9(0,pw,(x,i)=>[x,Math.max(0,o[i]+3)]),[[pw,0],[0,0]])}
    if(cy<rows-1){const o=hs[cy+1];edge(seg9(0,pw,(x,i)=>[x,ph+Math.min(0,o[i]-3)]),[[pw,ph],[0,ph]])}}
  function paint(){btns.forEach((b,i)=>{piece(b.querySelector('canvas'),pos[i]);b.classList.toggle('on',sel===i)})}
  const right=()=>pos.filter((p,i)=>p===i).length;
  function ui(){const s=Math.max(0,Math.ceil(left/1000/TS()));tb.innerHTML=timerBar(left,total,'เข้าที่ '+right()+'/'+n+' ชิ้น · เหลือ '+s+' วินาที');mm.textContent=msg}
  c.act=(m,b)=>{if(m!=='pc'||c.over)return;const i=+b.dataset.i;if(sel==null){sel=i;msg='เลือกชิ้นที่ '+(i+1)+' แล้ว แตะอีกชิ้นเพื่อสลับ';env.sfx('paper')}
    else if(sel===i){sel=null;msg=''}else{[pos[sel],pos[i]]=[pos[i],pos[sel]];sel=null;msg='';env.sfx('paper');if(right()===n){paint();ui();
      const big=document.createElement('canvas');big.className='mgcv';const g2=hidpi(big,W,H);g2.drawImage(src,0,0,W,H);
      c.end('win',`<div class="mgdoc"></div>`);el.querySelector('.mgdoc').appendChild(big);return}}paint();ui()};
  let k=0;c.loop(dt=>{left-=dt;if(left<=0){left=0;ui();return c.end('fail')}if(++k%10===0)ui()});paint();ui();
  c.state=()=>({type:'tear',pos:pos.slice(),right:right(),n,left,over:c.over});
  c.solve=stay=>{for(let i=0;i<n&&!c.over;i++){if(pos[i]===i)continue;const j=pos.indexOf(i);c.act('pc',btns[i]);c.act('pc',btns[j])}if(!stay)c.ok()};
  c.fail=stay=>{left=0;c.end('fail');if(!stay)c.ok()};
  return c}

// ---------- c) ไล่ภาพกล้องวงจรปิด: หาภาพที่มีคน และภาพที่เวลากระโดด ----------
const hms=s=>{s=((s%86400)+86400)%86400;return [s/3600|0,(s/60|0)%60,s%60].map(x=>String(x).padStart(2,'0')).join(':')};
const secs=t=>{const a=String(t).split(':').map(Number);return a[0]*3600+(a[1]||0)*60+(a[2]||0)};
function cctv(el,sp,env){const r=rng(sp.seed),L=sp.lvl,cf=sp.cfg||{},n=(cf.n||14)+3*L,step=cf.step||20,total=((cf.time||60)-5*L)*1000,miss0=L>=2?2:3;
  // ตำแหน่งรอยตัดและคนในภาพมาจากเมล็ด เวลาบนนาฬิกาตรงกับเรื่อง: ภาพก่อนรอยตัดจบที่ cut[0] ภาพหลังรอยตัดเริ่มที่ cut[1]
  // รอยตัดอยู่ในช่วงที่ยังมีที่ให้คนอยู่ฝั่งที่กำหนด แล้วเลือกภาพคนจากรายการที่ห่างรอยตัดอย่างน้อยสองภาพ (ไม่วนสุ่มจนค้าง)
  const lo=cf.figBefore?4:2,hi=cf.figAfter?n-4:n-3,cutI=lo+(r()*(hi-lo+1)|0);
  const fc=[...Array(n-2).keys()].map(i=>i+1).filter(i=>Math.abs(i-cutI)>=2&&!(cf.figAfter&&i<cutI)&&!(cf.figBefore&&i>=cutI)),figI=fc[r()*fc.length|0];
  const c0=secs(cf.cut?cf.cut[0]:'02:10:00'),c1=secs(cf.cut?cf.cut[1]:'02:40:00'),ts=[...Array(n).keys()].map(i=>i<cutI?c0-(cutI-1-i)*step:c1+(i-cutI)*step);
  const figX=30+r()*90,noise=[...Array(n)].map(()=>[...Array(1+(r()*3|0))].map(()=>[r()*96|0,r()]));
  let f=0,left=total,miss=miss0,got={fig:false,cut:false},msg='';const c=base(el,sp,env);
  shell(el,sp,`<div class="mgt"></div><canvas class="mgcv" aria-label="ภาพจากกล้อง"></canvas>
   <div class="mgscrub"><button class="act" data-m="prev" aria-label="ภาพก่อนหน้า">ก่อนหน้า</button><input type="range" min="0" max="${n-1}" value="0" aria-label="เลื่อนเวลา"><button class="act" data-m="next" aria-label="ภาพถัดไป">ถัดไป</button></div>
   <div class="mgmarks"><button class="act" data-m="fig">มีคนในภาพนี้<small>ผิดเสียโอกาส</small></button><button class="act" data-m="cut">เวลากระโดดตรงภาพนี้<small>เทียบกับภาพก่อนหน้า</small></button></div><p class="mgmsg" aria-live="polite"></p>`);
  const cv=el.querySelector('.mgcv'),g=hidpi(cv,320,192),tb=el.querySelector('.mgt'),mm=el.querySelector('.mgmsg'),rg=el.querySelector('input[type=range]');
  const off=document.createElement('canvas');off.width=160;off.height=96;const og=off.getContext('2d');
  function frame(){og.setTransform(1,0,0,1,0,0);try{env.scene(og,cf.scene||'corr',f*2,cf.night!==0)}catch(e){og.fillStyle='#223';og.fillRect(0,0,160,96)}
    if(f===figI){const a=L>=2?.55:L?.72:.9,x=figX,y=cf.figY||44;og.globalAlpha=a;og.fillStyle='#0b0b0b';og.fillRect(x-4,y,9,22);og.fillRect(x-3,y+22,3,10);og.fillRect(x+2,y+22,3,10);og.beginPath();og.arc(x+.5,y-4,4,0,7);og.fill();
      if(cf.figCol){og.fillStyle=cf.figCol;og.globalAlpha=a*.5;og.fillRect(x-4,y+2,9,14)}og.globalAlpha=1}
    const im=og.getImageData(0,0,160,96),d=im.data,shift=f>=cutI?6:0;
    for(let i=0;i<d.length;i+=4){const v=(d[i]*.3+d[i+1]*.59+d[i+2]*.11)*1.15+10+shift;d[i]=v*.92;d[i+1]=v;d[i+2]=v*.92}
    noise[f].forEach(([y,k])=>{for(let x=0;x<160;x++){const j=(y*160+x)*4;const v=(d[j+1]+60+k*60)/2;d[j]=d[j+1]=d[j+2]=v}});og.putImageData(im,0,0);
    g.imageSmoothingEnabled=false;g.drawImage(off,0,0,320,192);g.fillStyle='rgba(0,0,0,.55)';g.fillRect(0,0,320,20);g.fillStyle='#e8f0e8';g.font=font(12,'mono');
    g.fillText((cf.cam||'CAM 01')+'  '+(cf.date||'')+' '+hms(ts[f]),6,14);g.fillStyle=(f%2)?'#cf4a32':'#7a2b1f';g.beginPath();g.arc(310,10,4,0,7);g.fill()}
  function ui(){const s=Math.max(0,Math.ceil(left/1000/TS()));tb.innerHTML=timerBar(left,total,'ภาพ '+(f+1)+'/'+n+' · '+hms(ts[f])+' · กดผิดได้อีก '+miss+' ครั้ง · เหลือ '+s+' วินาที');
    mm.innerHTML=[got.fig?`<span class="mgok">คนในภาพ ${hms(ts[figI])}</span>`:'',got.cut?`<span class="mgok">เวลาโดด ${hms(ts[cutI-1])} ไป ${hms(ts[cutI])}</span>`:'',esc(msg)].filter(Boolean).join(' ');
    el.querySelector('[data-m=fig]').disabled=got.fig;el.querySelector('[data-m=cut]').disabled=got.cut}
  const go=i=>{f=Math.max(0,Math.min(n-1,i));rg.value=f;msg='';frame();ui()};
  rg.addEventListener('input',()=>{if(!c.over)go(+rg.value)});
  c.act=m=>{if(c.over)return;if(m==='prev')return go(f-1);if(m==='next')return go(f+1);
    if(m==='fig'||m==='cut'){const ok=m==='fig'?f===figI:f===cutI;if(ok){got[m]=true;env.sfx('sting');msg=''}else{miss--;env.sfx('bad');msg=m==='fig'?'ไม่มีใครในภาพนี้ เป็นแค่เงา':'เวลาภาพนี้ต่อจากภาพก่อนหน้าปกติ'}
      if(got.fig&&got.cut){ui();return c.end('win',`<p class="mgok">คนในภาพ ${hms(ts[figI])} · ภาพหายตั้งแต่ ${hms(ts[cutI-1])} ถึง ${hms(ts[cutI])}</p>`)}if(miss<=0){ui();return c.end('fail')}ui()}};
  let k=0;c.loop(dt=>{left-=dt;if(left<=0){left=0;ui();return c.end('fail')}if(++k%10===0)ui()});frame();ui();
  c.state=()=>({type:'cctv',f,n,figI,cutI,got:{...got},miss,left,over:c.over});
  c.solve=stay=>{go(figI);c.act('fig');if(!c.over){go(cutI);c.act('cut')}if(!stay)c.ok()};
  c.fail=stay=>{let i=0;while(!c.over&&i<n){if(i!==figI){go(i);c.act('fig')}i++}if(!c.over)c.end('fail');if(!stay)c.ok()};
  c.goto=go;return c}

// ---------- d) ถอดรหัสตู้เซฟ: เลขมาจากหลักฐานที่ถืออยู่ UI บอกแค่ว่าชิ้นไหนน่าเกี่ยว ----------
function safe(el,sp,env){const r=rng(sp.seed),L=sp.lvl,cf=sp.cfg||{},code=String(cf.code||'0000'),len=code.length,tries0=(cf.tries||3)-(L>=2?1:0);
  const look=new Set([...(cf.from||[]),...(cf.decoy||[])]),rel=shuffle(sp.held.filter(h=>look.has(h.id)),r),other=sp.held.filter(h=>!look.has(h.id));
  let tries=tries0,cur='',log=[],read=null,showAll=false;const c=base(el,sp,env);
  const keys=['1','2','3','4','5','6','7','8','9','del','0','try'];
  shell(el,sp,`<div class="mgdial" aria-live="polite"></div><div class="mgkeys">${keys.map(k=>`<button class="act" data-m="k" data-k="${k}">${k==='del'?'ลบ':k==='try'?'ลอง':k}</button>`).join('')}</div><div class="mglog"></div><h4 class="mgh">หลักฐานที่น่าเกี่ยว</h4><div class="mgrel"></div>`);
  const dial=el.querySelector('.mgdial'),lg=el.querySelector('.mglog'),rl=el.querySelector('.mgrel');
  function ui(){dial.innerHTML=`<span class="mglbl">${esc(cf.label||'ตู้เซฟ')} · เหลือ ${tries} ครั้ง</span>`+[...Array(len)].map((_,i)=>`<i>${cur[i]!=null?cur[i]:''}</i>`).join('');
    lg.innerHTML=log.map(x=>`<p>${x[0]} · ${x[1]}</p>`).join('');
    rl.innerHTML=(rel.length?rel.map(h=>`<button class="mgchip ${read===h.id?'on':''}" data-m="rd" data-c="${h.id}">${esc(h.t)}</button>`).join(''):`<p class="mgnote">${esc(cf.none||'ในแฟ้มยังไม่มีอะไรบอกเลขชุดนี้ได้ชัด ลองเดา หรือข้ามไปก่อน')}</p>`)+
      (other.length?`<button class="mgchip ghost" data-m="all">${showAll?'ซ่อน':'ดู'}หลักฐานอื่นในแฟ้ม (${other.length})</button>`:'')+
      (showAll?other.map(h=>`<button class="mgchip ghost ${read===h.id?'on':''}" data-m="rd" data-c="${h.id}">${esc(h.t)}</button>`).join(''):'')+
      (read?`<p class="mgread">${esc((sp.held.find(h=>h.id===read)||{}).d||'')}</p>`:'');
    el.querySelectorAll('[data-m=k]').forEach(b=>{const k=b.dataset.k;b.disabled=!!c.over||(k==='try'?cur.length<len:k==='del'?!cur.length:cur.length>=len)})}
  c.act=(m,b)=>{if(c.over)return;if(m==='rd'){read=read===b.dataset.c?null:b.dataset.c;return ui()}if(m==='all'){showAll=!showAll;return ui()}
    if(m!=='k')return;const k=b.dataset.k;if(k==='del'){cur=cur.slice(0,-1);return ui()}
    if(k==='try'){if(cur.length<len)return;if(cur===code){ui();return c.end('win',`<p class="mgok">${esc(cf.label||'ตู้เซฟ')} เปิดด้วย ${code}</p>`)}
      const hit=[...cur].filter((d,i)=>d===code[i]).length;tries--;log.push([cur,'ไฟแดง · ถูกตำแหน่ง '+hit+' หลัก']);cur='';env.sfx('bad');if(tries<=0){ui();return c.end('fail')}return ui()}
    if(cur.length<len){cur+=k;env.sfx('click')}ui()};
  ui();
  const press=k=>{const b=el.querySelector(`[data-m=k][data-k="${k}"]`);if(b)c.act('k',b)};
  c.state=()=>({type:'safe',cur,tries,rel:rel.map(h=>h.id),log:log.slice(),over:c.over});
  c.type=s=>{[...String(s)].forEach(press);press('try')};
  c.solve=stay=>{while(cur.length)press('del');c.type(code);if(!stay)c.ok()};
  c.fail=stay=>{let g=0;while(!c.over){let w=String(g++).padStart(len,'0').slice(-len);if(w===code)continue;while(cur.length)press('del');c.type(w)}if(!stay)c.ok()};
  return c}

// ---------- e) ซักปากคำจับจังหวะ: มาตรใจแข็ง เลือกกดดัน ผ่อน รอ ตามท่าทาง ----------
const CUES={
 p:['ตอบเร็วเกินไป ราวกับซ้อมประโยคนี้มาก่อน','สบตาคุณแวบเดียว แล้วหันไปมองประตู','หัวเราะแห้งๆ ทั้งที่ไม่มีอะไรตลก','เอามือลูบต้นคอ แล้วพูดว่า “ก็บอกไปแล้วไง”','ตอบคำถามด้วยคำถาม “แล้วคุณล่ะ คืนนั้นอยู่ไหน”','เล่าเวลาเดิมซ้ำ แต่คราวนี้ช้ากว่าเดิมสิบนาที','เคาะนิ้วกับโต๊ะเร็วขึ้นเรื่อยๆ แล้วรีบเปลี่ยนเรื่อง'],
 e:['เสียงเริ่มสั่น ไหล่ลู่ลงทีละนิด','ตาแดง กำมือแน่นอยู่บนเข่า','ก้มมองพื้นนาน แล้วพูดเบาๆ ว่า “ไม่ได้อยากให้เป็นแบบนี้”','มือที่ถือแก้วน้ำสั่นจนน้ำกระฉอก','ถามขึ้นมาเองว่า “ถ้าพูดไป จะมีใครเดือดร้อนไหม”','หลับตาแน่น เหมือนกำลังกลั้นอะไรไว้'],
 w:['เริ่มเล่าเองโดยไม่ต้องถาม ประโยคยาวขึ้นเรื่อยๆ','หยุดกลางประโยค เหมือนกำลังชั่งใจว่าจะพูดต่อไหม','หยิบแก้วน้ำขึ้นจิบ แล้ววางลงช้าๆ','มองออกไปนอกหน้าต่าง ริมฝีปากขยับเหมือนกำลังเรียงคำ','พูดวนเรื่องเดิม แต่มีรายละเอียดใหม่โผล่มาทีละนิด','ถอนหายใจยาว แล้วเอนหลังพิงเก้าอี้']};
const ACT={p:['กดดัน','ซักตรงจุดที่ไม่ตรงกัน'],e:['ผ่อน','พูดให้ใจเย็นลง'],w:['รอ','เงียบ ปล่อยให้พูดเอง']};
function talk(el,sp,env){const r=rng(sp.seed),L=sp.lvl,cf=sp.cfg||{},beats=cf.beats||6,need=(cf.need||3)+(L>=2?1:0),bt=((cf.beat||9)-L)*1000;
  // ลำดับจังหวะที่ถูก: มีครบสามแบบในช่วงต้น ที่เหลือสุ่ม
  const seq=shuffle(['p','e','w'],r).concat([...Array(beats-3)].map(()=>'pew'[r()*3|0]));const pools={p:shuffle(CUES.p.slice(),r),e:shuffle(CUES.e.slice(),r),w:shuffle(CUES.w.slice(),r)},used={p:0,e:0,w:0};
  const cues=seq.map(k=>pools[k][used[k]++%pools[k].length]);
  let i=0,comp=cf.start||70-10*L,truth=0,left=bt,last='',bits=[];const c=base(el,sp,env),w=sp.who||{name:'เขา'};
  shell(el,sp,`<div class="mgface">${w.img?`<img src="${w.img}" alt="${esc(w.name)}" width="72" height="72">`:''}<div><b>${esc(w.name)}</b><p class="mgcue" aria-live="polite"></p></div></div>
   <div class="mgmeter"><span>ใจแข็ง</span><div class="bar"><i></i></div><span class="mgtr"></span></div><div class="mgt"></div>
   <div class="mgacts">${['p','e','w'].map(k=>`<button class="act" data-m="a" data-k="${k}">${ACT[k][0]}<small>${ACT[k][1]}</small></button>`).join('')}</div><p class="mgmsg" aria-live="polite"></p><div class="mgbits"></div>`,
   `<p class="mglegend">ยังตั้งหลักได้แต่พูดไม่ตรง: กดดัน · ใจเริ่มอ่อน: ผ่อน · กำลังจะพูดเอง: รอ</p>`);
  const cue=el.querySelector('.mgcue'),bar=el.querySelector('.mgmeter i'),tr=el.querySelector('.mgtr'),tb=el.querySelector('.mgt'),mm=el.querySelector('.mgmsg'),bb=el.querySelector('.mgbits');
  const BITS=cf.bits||['“คืนนั้น...”','“ก็ได้ จะเล่าให้ฟัง”','“ไม่ได้ตั้งใจจะปิดใคร”','“มีคนบอกให้เงียบไว้”'];
  function ui(){cue.textContent=i<beats?cues[i]:'';bar.style.width=Math.max(0,comp)+'%';bar.parentNode.classList.toggle('low',comp<30);tr.textContent='ความจริงที่หลุดออกมา '+truth+'/'+need;
    tb.innerHTML=timerBar(left,bt,'จังหวะที่ '+Math.min(i+1,beats)+'/'+beats+' · ไม่เลือกถือว่ารอ');mm.textContent=last;bb.innerHTML=bits.map(t=>`<p>${esc(t)}</p>`).join('')}
  function pick(k){if(c.over)return;const want=seq[i];
    if(k===want){truth++;bits.push(BITS[(truth-1)%BITS.length]);if(k==='p')comp-=8;if(k==='e')comp=Math.min(100,comp+10);last='ถูกจังหวะ';env.sfx('talk')}
    else if(k==='p'){comp-=40;last='กดดันผิดจังหวะ เขาเม้มปาก กอดอกแน่นขึ้น';env.sfx('bad')}
    else{comp-=15;last=k==='e'?'ผ่อนผิดจังหวะ เขาได้ทีตั้งหลักใหม่':'รอนานเกินไป เขาเปลี่ยนเรื่อง';env.sfx('bad')}
    i++;left=bt;if(truth>=need){ui();return c.end('win',`<div class="mgbits">${bits.map(t=>`<p>${esc(t)}</p>`).join('')}</div>`)}
    if(comp<=0||i>=beats){comp=Math.max(0,comp);ui();return c.end('fail')}ui()}
  c.act=(m,b)=>{if(m==='a')pick(b.dataset.k)};
  let k=0;c.loop(dt=>{left-=dt;if(left<=0){pick('w');return}if(++k%6===0)ui()});ui();
  const press=k=>c.act('a',el.querySelector(`[data-m=a][data-k="${k}"]`));
  c.state=()=>({type:'talk',i,want:seq[i],comp,truth,need,beats,over:c.over});
  c.solve=stay=>{while(!c.over)press(seq[i]);if(!stay)c.ok()};
  c.fail=stay=>{while(!c.over)press(seq[i]==='p'?'e':'p');if(!stay)c.ok()};
  return c}

// ---------- f) ถอดรหัสจดหมาย (ตอนที่ 9): กุญแจอยู่บนจอ แตะคำตามลำดับ ผิดได้ไม่กี่ครั้ง คำใบ้สามขั้น ขั้นละราคาเล็กๆ ----------
// cfg: {kind, key:HTML กุญแจ, fold?:HTML ตอนพับ, msg:ข้อความรหัส, toks:[{k,t,n?}], grid?:{cols,rowL?,colL?} (ปุ่มคำเรียงเป็นตาราง) | rows?:[[k...]] (ปุ่มคำเรียงเป็นแถวพร้อมป้าย rowL)
//   ans:[k...] ตามลำดับ, tries, hints:[t1,t2,t3], hfx:[fx...] ราคาของคำใบ้แต่ละขั้น (เอนจินคิดตอนจบ ป้ายมาจาก sp.hl), done?:ข้อความเมื่อถอดได้}
// ไม่มีช่องพิมพ์ แตะอย่างเดียว · ไม่มีเวลาจำกัด · ตัวควบคุมบอกจำนวนคำใบ้ที่ใช้ให้เอนจิน (c.info)
function cipher(el,sp,env){const cf=sp.cfg||{},L=sp.lvl,toks=cf.toks||[],ans=cf.ans||[],n=ans.length,tries0=Math.max(1,(cf.tries||3)-(L>=2?1:0)),H=cf.hints||[],HL=sp.hl||[];
  const T=k=>(toks.find(x=>x.k===k)||{t:k}).t;
  let cur=[],tries=tries0,hints=0,log=[],fold=false,msg='';const c=base(el,sp,env);c.info=()=>({hints});
  const btn=x=>`<button class="act ctok" data-m="t" data-k="${esc(x.k)}">${x.n!=null?`<i>${esc(x.n)}</i>`:''}${esc(x.t)}</button>`;
  const tokHtml=()=>{if(cf.grid){const G=cf.grid,cols=G.cols||4;let h=`<div class="cgrid" style="grid-template-columns:${G.rowL?'auto ':''}repeat(${cols},minmax(0,1fr))">`;
      if(G.colL)h+=(G.rowL?'<span></span>':'')+G.colL.map(x=>`<span class="chd">${esc(x)}</span>`).join('');
      for(let r=0;r*cols<toks.length;r++){if(G.rowL)h+=`<span class="chd">${esc(G.rowL[r]||'')}</span>`;h+=toks.slice(r*cols,r*cols+cols).map(btn).join('')}return h+'</div>'}
    if(cf.rows)return `<div class="crows">${cf.rows.map((row,i)=>`<div class="crow"><span class="chd">${esc((cf.rowL||[])[i]||'')}</span><div>${row.map(k=>btn(toks.find(x=>x.k===k)||{k,t:k})).join('')}</div></div>`).join('')}</div>`;
    return `<div class="cchips">${toks.map(btn).join('')}</div>`};
  shell(el,sp,`<div class="ckey"></div><p class="ccode">${esc(cf.msg||'')}</p><div class="cans" aria-live="polite"></div><div class="ctoks">${tokHtml()}</div>
   <div class="crow2"><button class="act" data-m="del">ลบคำท้าย<small>ไม่เสียอะไร</small></button><button class="act primary" data-m="try">ลองคำตอบ<small>ผิดเสียโอกาสหนึ่งครั้ง</small></button></div>
   <p class="mgmsg" aria-live="polite"></p><div class="mglog"></div><div class="chint"></div>`);
  const kb=el.querySelector('.ckey'),ab=el.querySelector('.cans'),mm=el.querySelector('.mgmsg'),lg=el.querySelector('.mglog'),hb=el.querySelector('.chint');
  function ui(){kb.innerHTML=(fold&&cf.fold?cf.fold:cf.key||'')+(cf.fold?`<button class="act cfold" data-m="fold">${fold?'คลี่กระดาษออก':'พับกระดาษตามรอยพับ'}<small>ไม่เสียอะไร</small></button>`:'');
    ab.innerHTML=`<span class="mglbl">คำตอบ ${cur.length}/${n} คำ · ผิดได้อีก ${tries} ครั้ง</span>`+[...Array(n)].map((_,i)=>`<i>${cur[i]!=null?esc(T(cur[i])):''}</i>`).join('');
    el.querySelectorAll('[data-m=t]').forEach(b=>{b.disabled=!!c.over||cur.length>=n||cur.includes(b.dataset.k);b.classList.toggle('on',cur.includes(b.dataset.k))});
    const d=el.querySelector('[data-m=del]'),t=el.querySelector('[data-m=try]');if(d)d.disabled=!!c.over||!cur.length;if(t)t.disabled=!!c.over||cur.length<n;
    mm.textContent=msg;lg.innerHTML=log.map(x=>`<p>${esc(x)}</p>`).join('');
    hb.innerHTML=H.slice(0,hints).map((h,i)=>`<p class="chtxt"><b>คำใบ้ ${i+1}</b> ${esc(h)}</p>`).join('')+(hints<H.length&&!c.over?`<button class="act" data-m="h">ขอคำใบ้ขั้นที่ ${hints+1}/${H.length}<small>${esc(HL[hints]||'ไม่เสียอะไร')}</small></button>`:'')}
  c.act=(m,b)=>{if(c.over)return;msg='';
    if(m==='fold'){fold=!fold;env.sfx('paper');return ui()}
    if(m==='h'){if(hints<H.length){hints++;env.sfx('paper')}return ui()}
    if(m==='t'){const k=b.dataset.k;if(cur.length<n&&!cur.includes(k)){cur.push(k);env.sfx('click')}return ui()}
    if(m==='del'){cur.pop();return ui()}
    if(m==='try'){if(cur.length<n)return;if(cur.every((k,i)=>k===ans[i])){ui();return c.end('win',`<p class="mgok">ถอดได้: ${esc(ans.map(T).join(' · '))}</p>${cf.done?`<p>${esc(cf.done)}</p>`:''}`)}
      const hit=cur.filter((k,i)=>k===ans[i]).length;tries--;log.push(cur.map(T).join(' ')+' · ไม่ใช่ ถูกตำแหน่ง '+hit+' คำ');cur=[];env.sfx('bad');msg='ยังไม่ใช่ ลองดูกุญแจอีกครั้ง';
      if(tries<=0){ui();return c.end('fail')}return ui()}};
  ui();
  const tap=k=>{const b=el.querySelector(`[data-m=t][data-k="${k}"]`);if(b)c.act('t',b)};
  c.state=()=>({type:'cipher',cur:cur.slice(),tries,hints,n,fold,over:c.over});
  c.solve=stay=>{while(cur.length)c.act('del');ans.forEach(tap);c.act('try');if(!stay)c.ok()};
  c.fail=stay=>{let g=0;while(!c.over&&g++<20){while(cur.length)c.act('del');const w=toks.map(x=>x.k).filter(k=>!ans.includes(k)).slice(0,n);
      if(w.length<n)w.push(...ans.slice().reverse().filter(k=>!w.includes(k)).slice(0,n-w.length));w.forEach(tap);c.act('try')}if(!c.over)c.end('fail');if(!stay)c.ok()};
  return c}
NAMES.cipher='ถอดรหัสจดหมาย';INSTR.cipher='อ่านกุญแจด้านบน แตะคำตามลำดับให้ครบ แล้วกด “ลองคำตอบ” ผิดได้ไม่กี่ครั้ง ติดตรงไหนขอคำใบ้ได้ทีละขั้น';
WIN.cipher='ตัวอักษรเรียงเป็นประโยคที่อ่านออก';FAIL.cipher='คุณวนอยู่กับกุญแจจนตาลาย ต้องพักไว้ก่อน';
// ---------- g) จับข้อความที่ไหลผ่าน: แตะบรรทัดที่ใช่ก่อนเลื่อนพ้นจอ ----------
// cfg = {hits:[[ชื่อ,ข้อความ]], lines:[[ชื่อ,ข้อความ]] ตัวลวง, need, lives, sec วินาทีที่ข้อความหนึ่งใช้ข้ามจอ, gap วินาทีระหว่างข้อความ, near ข้อความใต้แถบ}
function feed(el,sp,env){const r=rng(sp.seed),L=sp.lvl,cf=sp.cfg||{},hits=cf.hits||[],need=Math.min(hits.length,cf.need||hits.length),lives0=cf.lives||3,H=()=>box.clientHeight||320;
  const D=shuffle([...(cf.lines||[])],r),per=cf.per||3,seq=[];hits.forEach((h,i)=>{const n=per-1+(r()*3|0);for(let k=0;k<n;k++)seq.push([0,...D[(seq.length*1+i)%D.length]]);seq.push([1,...h])});seq.push([0,...D[0]],[0,...D[1%D.length]]);
  const sec=(cf.sec||6.5)-.7*L,gap=((cf.gap||1.15)-.12*L)*1000;let i=0,t=gap,got=0,miss=0,bad=0;const c=base(el,sp,env),live=[];
  shell(el,sp,`<div class="mgt"></div><div class="mgfeed" role="group" aria-label="แชตที่กำลังไหล"></div><p class="mgmsg" aria-live="polite"></p>`);
  const box=el.querySelector('.mgfeed'),tb=el.querySelector('.mgt'),mm=el.querySelector('.mgmsg');
  const ui=()=>{tb.innerHTML=timerBar(hits.length-got-miss,hits.length,'เก็บได้ '+got+'/'+need+' · แตะผิดได้อีก '+(lives0-bad)+' ครั้ง'+(miss?' · หลุดไป '+miss:''))};
  const judge=()=>{ui();if(got>=need)return c.end('win');if(bad>=lives0||hits.length-miss<need)return c.end('fail')};
  function add(){const s=seq[i],b=document.createElement('button');b.type='button';b.dataset.m='f'+i;b.innerHTML='<b>'+esc(s[1])+'</b>'+esc(s[2]);box.appendChild(b);live.push({b,k:i,hit:s[0],y:H(),h:Math.max(44,b.offsetHeight)});i++}
  c.act=m=>{const o=live.find(x=>'f'+x.k===m);if(!o||o.done||c.over)return;o.done=1;if(o.hit){got++;o.b.classList.add('hit');env.sfx('clue')}else{bad++;o.b.classList.add('bad');mm.textContent='ไม่ใช่บรรทัดนี้';env.sfx('bad')}judge()};
  c.loop(dt=>{t+=dt;const last=live[live.length-1];if(i<seq.length&&t>=gap&&(!last||last.y+last.h+6<H())){t=0;add()}
    const v=(H()+50)/(sec*1000)*dt;for(let k=live.length-1;k>=0;k--){const o=live[k];o.y-=v;o.b.style.transform='translateY('+o.y.toFixed(1)+'px)';if(o.y<-o.h-4){o.b.remove();live.splice(k,1);if(o.hit&&!o.done){miss++;mm.textContent='หลุดไปหนึ่งบรรทัด';judge();if(c.over)return}}}
    if(i>=seq.length&&!live.length&&!c.over)c.end(got>=need?'win':'fail')});add();ui();
  c.state=()=>({type:'feed',got,need,miss,bad,lives:lives0,over:c.over,hot:live.filter(o=>o.hit&&!o.done).map(o=>'f'+o.k),cold:live.filter(o=>!o.hit&&!o.done).map(o=>'f'+o.k)});
  c.solve=stay=>{got=need;judge();if(!stay)c.ok()};c.fail=stay=>{bad=lives0;judge();if(!stay)c.ok()};return c}

// ---------- h) เทียบเสียง: เลือกแถบคลื่นที่จังหวะตรงกับแถบต้นแบบ เล่นได้โดยไม่ต้องเปิดเสียง ----------
// cfg = {rounds, time, a ชื่อแถบต้นแบบ, b [ชื่อตัวเลือก], tone เสียงประกอบ}
function sync(el,sp,env){const r=rng(sp.seed),L=sp.lvl,cf=sp.cfg||{},R=cf.rounds||3,N=(cf.b||[]).length||3,total=((cf.time||40)-4*L)*1000,BT=12+2*L;
  const pat=()=>{const p=[];let x=.05+r()*.05;while(p.length<5+L+(r()*2|0)&&x<.93){p.push([x,.35+r()*.65]);x+=.07+r()*.13}return p};
  const twist=(p,k)=>{const q=p.map(a=>[...a]),i=1+(r()*(q.length-2)|0),d=(k?-1:1)*(.075-.012*L);q[i][0]=Math.min(.95,Math.max(.03,q[i][0]+d));const j=(i+1+(r()*(q.length-1)|0))%q.length;q[j][1]=q[j][1]>.65?.3:1;return q};
  let n=0,left=total,ph=0,ref,opt,ans,msg='';const c=base(el,sp,env),Cv=[];
  shell(el,sp,`<div class="mgt"></div><p class="mgh">${esc(cf.a||'เสียงในสาย')}</p><canvas class="mgcv" aria-label="คลื่นเสียงต้นแบบ"></canvas><div class="mgsync">${[...Array(N)].map((_,i)=>`<button class="act mgopt" data-m="o${i}"><span>${esc((cf.b||[])[i]||'เสียงที่ '+(i+1))}</span><canvas></canvas></button>`).join('')}</div><p class="mgmsg" aria-live="polite"></p>`);
  const tb=el.querySelector('.mgt'),mm=el.querySelector('.mgmsg'),B=[...el.querySelectorAll('.mgopt')];const g0=hidpi(el.querySelector('.mgcv'),320,64);B.forEach(b=>Cv.push(hidpi(b.querySelector('canvas'),320,48)));
  function deal(){ref=pat();ans=r()*N|0;opt=[...Array(N)].map((_,i)=>i===ans?ref:twist(ref,i%2));B.forEach(b=>{b.disabled=false;b.classList.remove('bad')});ph=0}
  function draw(g,p,h,col){g.clearRect(0,0,320,h);g.fillStyle='#0a1319';g.fillRect(0,0,320,h);g.fillStyle='#1d3340';for(let i=1;i<BT;i++)g.fillRect(i*320/BT,0,1,h);const x=ph*320;
    p.forEach(q=>{const cx=q[0]*320,lit=Math.abs(cx-x)<9;g.fillStyle=lit?'#fff4d0':col;for(let k=-7;k<=7;k++){const a=q[1]*(h*.44)*Math.exp(-k*k/14)*(.7+.3*Math.abs(Math.sin(k*2.1)));g.fillRect(cx+k*2.1,h/2-a,1.5,a*2)}});
    g.fillStyle='rgba(255,90,108,.9)';g.fillRect(x,0,2,h)}
  const ui=()=>{const s=Math.max(0,Math.ceil(left/1000/TS()));tb.innerHTML=timerBar(left,total,'รอบ '+Math.min(n+1,R)+'/'+R+' · เหลือ '+s+' วินาที');mm.textContent=msg};
  c.act=m=>{if(c.over||m[0]!=='o')return;const i=+m.slice(1);if(i===ans){n++;env.sfx('clue');msg='ตรงกันทุกจังหวะ';if(n>=R){ui();return c.end('win')}deal()}else{left-=6000;msg='ไม่ตรง มีจังหวะหนึ่งเพี้ยนไป';B[i].classList.add('bad');B[i].disabled=true;env.sfx('bad')}ui()};
  let k=0;c.loop(dt=>{left-=dt;const a=ph;ph=(ph+dt/2600)%1;ref.forEach(q=>{if(a<q[0]&&ph>=q[0]&&cf.tone)env.sfx(cf.tone)});if(left<=0){left=0;ui();return c.end('fail')}draw(g0,ref,64,'#f2a541');opt.forEach((p,i)=>draw(Cv[i],p,48,'#7fc4e0'));if(++k%6===0)ui()});deal();ui();
  c.state=()=>({type:'sync',n,R,ans,left,over:c.over});c.solve=stay=>{while(!c.over)c.act('o'+ans);if(!stay)c.ok()};c.fail=stay=>{left=0;c.end('fail');if(!stay)c.ok()};return c}

// ---------- i) วิ่งฝ่าฝน: สามเลน หลบของขวาง ไปให้ถึงก่อนหมดเวลา ----------
// cfg = {len ระยะ (วินาทีที่วิ่งไม่ชนเลย), time, mode 'alley'|'road'|'stair' (ในอาคาร ไม่มีฝน)|'dike' (ถนนดินกลางน้ำ มีโคมปลายทาง), to:'door' ปลายทางของ stair เป็นประตูสว่างแทนเครื่องปั่นไฟ, near}
function run(el,sp,env){const r=rng(sp.seed),L=sp.lvl,cf=sp.cfg||{},len=(cf.len||17)*1000,total=((cf.time||26)-1.5*L)*1000,road=cf.mode==='road',ind=cf.mode==='stair',dike=cf.mode==='dike',hut=cf.to==='door',dry=!!cf.dry,W=320,H=360,PY=296,LX=l=>W/2+(l-1)*74;
  let lane=1,x=LX(1),d=0,left=total,stun=0,shake=0,hits=0,t0=0;const c=base(el,sp,env);
  // แถวของขวาง: เว้นอย่างน้อยหนึ่งเลนเสมอ และเลนว่างขยับได้ทันหนึ่งช่องต่อแถว
  const rows=[];{let free=1,at=1500;while(at<len-900){const f=Math.max(0,Math.min(2,free+(r()*3|0)-1)),two=r()<.42+.12*L,A=[0,1,2].filter(q=>q!==f);shuffle(A,r);rows.push({at,o:(two?A:A.slice(0,1)).map(l=>({l,k:r()*4|0}))});free=f;at+=1080-130*L+r()*380}}
  shell(el,sp,`<div class="mgt"></div><canvas class="mgcv" aria-label="ทางวิ่งสามเลน"></canvas><div class="mgrun"><button class="act primary" data-m="l">ซ้าย</button><button class="act primary" data-m="r">ขวา</button></div>`);
  const cv=el.querySelector('.mgcv'),g=hidpi(cv,W,H),tb=el.querySelector('.mgt');cv.style.maxHeight='56vh';cv.style.width='auto';cv.style.maxWidth='100%';cv.style.margin='0 auto';cv.style.touchAction='manipulation';
  const Bx=(x,y,w,h,q)=>{g.fillStyle=q;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))},glowAt=(x,y,R,q)=>{const G=g.createRadialGradient(x,y,1,x,y,R);G.addColorStop(0,q);G.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=G;g.fillRect(x-R,y-R,R*2,R*2)};
  const VP=70,pr=q=>{const k=Math.max(0,Math.min(1.35,q));return{k,y:VP+(PY-VP)*k*k,s:.18+.82*k*k}},px=(l,s)=>W/2+(l-1)*74*s;
  function obst(o,p){const s=p.s,X=px(o.l,s),Y=p.y,w=50*s,h=34*s;Bx(X-w*.55,Y-2*s,w*1.1,5*s,'rgba(0,0,0,.45)');
    if(dry){if(o.k%2){for(let j=0;j<4;j++)for(let i=0;i<3;i++){Bx(X-w*.56,Y-h*(.16+j*.17)+i,w*(1.12-j*.2),h*.13,j%2?'#8a9a4a':'#a8a058');Bx(X-w*(.56-j*.1),Y-h*(.16+j*.17),w*.06,h*.13,'#e2d8a0')}}else{Bx(X-w*.4,Y-h*.72,w*.8,h*.72,'#6e4a28');for(const z of [.66,.44,.22])Bx(X-w*.4,Y-h*z,w*.8,h*.05,'#a87a44');Bx(X-w*.4,Y-h*.72,w*.8,h*.06,'#c89a5c')}return}
    if(road){if(o.k%2){Bx(X-w*.42,Y-h*.4,w*.84,h*.42,'#e06a2a');Bx(X-w*.3,Y-h*1.1,w*.6,h*.75,'#e8803a');Bx(X-w*.34,Y-h*.8,w*.68,h*.2,'#f4efe2')}else{Bx(X-w*.6,Y-h*.28,w*1.2,h*.3,'#2a5c80');Bx(X-w*.5,Y-h*.24,w,h*.12,'#8ac0e0')}return}
    if(dike){if(o.k===0){for(let i=0;i<4;i++){Bx(X-w*.5+i*w*.27,Y-h*(.9+(i%2)*.2),w*.13,h*(.9+(i%2)*.2),i%2?'#6a5238':'#7c6246')}Bx(X-w*.55,Y-h*.62,w*1.1,h*.13,'#8a6e4e')}
      else if(o.k===1){Bx(X-w*.36,Y-h*1.7,w*.72,h*1.7,'#4a3626');Bx(X-w*.31,Y-h*1.6,w*.29,h*1.45,'#5e4632');Bx(X+w*.03,Y-h*1.6,w*.28,h*1.45,'#5e4632');Bx(X-w*.06,Y-h*.95,w*.12,h*.12,'#b89a5a')}
      else if(o.k===2){Bx(X-w*.6,Y-h*.34,w*1.2,h*.34,'#5a4430');Bx(X-w*.6,Y-h*.34,w*1.2,h*.1,'#7a6044');Bx(X+w*.46,Y-h*.32,w*.14,h*.28,'#a88a5e')}
      else{Bx(X-w*.56,Y-h*.16,w*1.12,h*.22,'#1c3440');Bx(X-w*.42,Y-h*.12,w*.6,h*.06,'#5a8496');Bx(X-w*.1,Y-h*.02,w*.5,h*.05,'#48707e')}return}
    if(ind){if(o.k===0||o.k===3){Bx(X-w*.38,Y-h*.9,w*.76,h*.9,'#3c4a58');Bx(X-w*.44,Y-h*1.0,w*.88,h*.16,'#5a6c7e');Bx(X-w*.36,Y-h*.98,w*.72,h*.1,'#d8d4c8');if(o.k===3){Bx(X-w*.1,Y-h*.82,w*.12,h*.5,'#d8d4c8');Bx(X+w*.16,Y-h*1.5,w*.08,h*.6,'#8a5a34')}}
      else if(o.k===1){Bx(X-w*.55,Y-h*.16,w*1.1,h*.2,'#b8b09a');Bx(X-w*.45,Y-h*.36,w*.5,h*.24,'#d8d0ba');Bx(X+w*.0,Y-h*.3,w*.42,h*.18,'#c8c0a8')}
      else{Bx(X-w*.55,Y-h*.95,w*1.1,h*.14,'#a8703c');for(const e of[-.48,.36]){Bx(X+w*e,Y-h*.82,w*.1,h*.82,'#7a4c26')}Bx(X-w*.42,Y-h*.45,w*.84,h*.08,'#7a4c26');Bx(X-w*.2,Y-h*1.12,w*.36,h*.18,'#d8d4c8')}return}
    if(o.k===0){Bx(X-w/2,Y-h,w,h,'#c8502f');Bx(X-w/2,Y-h,w,h*.22,'#e87850');for(let i=0;i<3;i++)Bx(X-w*.42+i*w*.3,Y-h*.62,w*.2,h*.34,'#7a2c18')}
    else if(o.k===1){Bx(X-w/2,Y-h*.8,w,h*.8,'#dfe8ea');Bx(X-w/2,Y-h*.95,w,h*.2,'#f6fbfb');Bx(X-w*.2,Y-h*.55,w*.4,h*.1,'#3a78a0')}
    else if(o.k===2){Bx(X-w*.55,Y-h*.55,w*1.1,h*.12,'#8a5a34');Bx(X-w*.5,Y-h*.45,w*.12,h*.45,'#6a4426');Bx(X+w*.38,Y-h*.45,w*.12,h*.45,'#6a4426');Bx(X-w*.4,Y-h*1.0,w*.8,h*.48,'#4f8a62')}
    else{Bx(X-w*.2,Y-h*1.25,w*.4,h*1.25,'#3a4048');Bx(X-w*.3,Y-h*1.45,w*.6,h*.25,'#5a636c');Bx(X-w*.12,Y-h*.9,w*.24,h*.5,'#c8a23a')}}
  function runner(X,Y,f){const b=Math.sin(f*Math.PI)*2,k=stun>0?'#7a3a48':'#2c3562',a=Math.sin(f*Math.PI*2);Bx(X-15,Y+1,30,4,'rgba(0,0,0,.5)');
    Bx(X-8,Y-16+(a>0?-4:0),7,16+(a>0?-3:0),'#20283c');Bx(X+1,Y-16+(a>0?0:-4),7,16+(a>0?0:-3),'#20283c');Bx(X-9,Y-3+(a>0?-7:0),9,5,'#e8e4dc');Bx(X+0,Y-3+(a>0?0:-7),9,5,'#e8e4dc');
    Bx(X-12,Y-40-b,24,26,k);Bx(X-12,Y-40-b,24,5,'#4a589a');Bx(X-17,Y-37-b+a*3,6,17,k);Bx(X+11,Y-37-b-a*3,6,17,k);Bx(X+12,Y-22-b-a*3,5,5,'#cfe0ff');glowAt(X+14,Y-22-b-a*3,34,'rgba(190,215,255,.35)');
    Bx(X-10,Y-58-b,20,19,'#16121a');Bx(X-13,Y-52-b,4,9,'#3a3d52');Bx(X+9,Y-52-b,4,9,'#c04ad8');Bx(X-8,Y-60-b,16,3,'#2a2230')}
  function draw(){const sh=shake>0?Math.sin(shake/18)*4:0;g.save();g.translate(sh,0);const q=Math.min(1,d/len),f=d/170;
    const G=g.createLinearGradient(0,0,0,H);G.addColorStop(0,'#0a1026');G.addColorStop(.2,road?'#3a2a4a':'#1c2b4c');G.addColorStop(.21,dry?'#4a3a26':'#2a2f3a');G.addColorStop(1,dry?'#2c2216':'#1a1e28');g.fillStyle=G;g.fillRect(-6,0,W+12,H);
    if(ind){const F=g.createLinearGradient(0,VP,0,H);F.addColorStop(0,'#3a2418');F.addColorStop(1,'#6a4428');g.fillStyle='#24170f';g.fillRect(-6,0,W+12,H);g.fillStyle=F;g.beginPath();g.moveTo(W/2-30,VP+4);g.lineTo(W/2+30,VP+4);g.lineTo(W/2+185,H);g.lineTo(W/2-185,H);g.fill();
      // ขั้นบันไดและผนังไม้ไหลเข้าหา
      for(let i=0;i<12;i++){const p=pr(((i/12)+(d/2600)%(1/12))*1.25);Bx(W/2-150*p.s,p.y,300*p.s,3*p.s+1,'rgba(20,10,4,.55)');Bx(W/2-150*p.s,p.y-2*p.s,300*p.s,2*p.s,'rgba(255,210,150,.16)')}}
    if(dike){const F=g.createLinearGradient(0,0,0,H);F.addColorStop(0,'#070b14');F.addColorStop(.2,'#121c28');F.addColorStop(.22,'#0e1c24');F.addColorStop(1,'#0a161c');g.fillStyle=F;g.fillRect(-6,0,W+12,H);
      g.fillStyle='#0b1218';g.beginPath();g.moveTo(-6,VP+4);for(let i=0;i<=16;i++)g.lineTo(i*21-6,VP-16-Math.sin(i*1.4+1)*7-(i%5===2?9:0));g.lineTo(W+6,VP+4);g.fill();
      const M=g.createLinearGradient(0,VP,0,H);M.addColorStop(0,'#2a2620');M.addColorStop(1,'#4e4436');g.fillStyle=M;g.beginPath();g.moveTo(W/2-26,VP+4);g.lineTo(W/2+26,VP+4);g.lineTo(W/2+150,H);g.lineTo(W/2-150,H);g.fill();
      for(let i=0;i<14;i++){const p=pr(((i/14)+(d/2600)%(1/14))*1.25);for(const s of[-1,1]){const lap=3+Math.sin(t0/300+i)*3;Bx(W/2+s*(122+lap)*p.s-(s<0?26*p.s:0),p.y,26*p.s,2.4*p.s+.6,'rgba(150,190,200,.34)');Bx(W/2+s*(158+(i%3)*14)*p.s,p.y-4*p.s,34*p.s,1.6*p.s+.4,'rgba(120,160,175,.22)')}Bx(W/2+((i*37)%120-60)*p.s,p.y,(16+i%4*6)*p.s,2*p.s+.4,'rgba(20,14,8,.4)')}}
    // ปลายทาง: ร้านสว่าง/ลานรถ หรือท้ายรถที่ใกล้เข้ามา
    if(road){const s=.30+.95*q*q,Y=VP+26+70*q*q,w=96*s,h=92*s;glowAt(W/2,Y,70*s+20,'rgba(255,60,50,.4)');Bx(W/2-w/2,Y-h,w,h,'#c9d0d0');Bx(W/2-1,Y-h,2,h,'#7a8488');for(let i=0;i<8;i++)Bx(W/2-w/2+4*s+i*w/8,Y-h+6*s,3*s,h-14*s,'#aab2b4');Bx(W/2-w/2,Y-3*s,w,8*s,'#22262c');Bx(W/2-w*.46,Y-2*s,w*.16,6*s,'#ff3a2c');Bx(W/2+w*.30,Y-2*s,w*.16,6*s,'#ff3a2c');Bx(W/2-w*.3,Y+4*s,w*.2,9*s,'#101216');Bx(W/2+w*.1,Y+4*s,w*.2,9*s,'#101216')}
    else if(dike){const s=.45+1.25*q*q,Y=VP+4+18*q,a=Math.sin(t0/620),x0=W/2+a*13*s,y0=Y-30*s-Math.cos(t0/310)*2;for(const k of[-26,-9,9,26])Bx(W/2+k*s-1.5*s,Y-10*s,3*s,14*s,'#1a130c');Bx(W/2-32*s,Y-13*s,64*s,5*s,'#3a2a1a');glowAt(x0,y0,(56+4*Math.sin(t0/90))*s,'rgba(255,186,90,.62)');Bx(x0-3*s,y0-5*s,6*s,9*s,'#ffe6a4');Bx(x0-4*s,y0+4*s,8*s,2.6*s,'#5a5a4a');Bx(x0-3.4*s,y0-7*s,6.8*s,2*s,'#5a5a4a');for(let i=0;i<4;i++)Bx(x0-(9-i*2)*s,Y+(5+i*4)*s,(18-i*4)*s,1.6*s,'rgba(255,190,100,.32)')}
    else if(ind&&hut){const s=.5+1.1*q*q,Y=VP+4+18*q;glowAt(W/2,Y-20,84*s,'rgba(255,214,140,.42)');Bx(W/2-26*s,Y-50*s,52*s,52*s,'#3a2616');Bx(W/2-20*s,Y-45*s,40*s,47*s,'#ffdf9c');Bx(W/2-20*s,Y-45*s,19*s,47*s,'#f2c878');Bx(W/2-1*s,Y-45*s,2*s,47*s,'#6a4628')}
    else if(ind){const s=.5+1.1*q*q,Y=VP+4+18*q;glowAt(W/2,Y-14,80*s,'rgba(140,230,180,.32)');Bx(W/2-26*s,Y-44*s,52*s,46*s,'#5a3a22');Bx(W/2-21*s,Y-39*s,42*s,41*s,'#12201a');Bx(W/2-14*s,Y-17*s,28*s,18*s,'#2e6a4e');Bx(W/2-14*s,Y-17*s,28*s,4*s,'#4a9a74');if((t0/160|0)%2)Bx(W/2+7*s,Y-11*s,3*s,3*s,'#ff7a5a');
      for(let i=0;i<5;i++){const z=((t0/1500)+i/5)%1;g.fillStyle='rgba(190,184,176,'+(.30*(1-z)).toFixed(3)+')';g.beginPath();g.arc(W/2+Math.sin(i*2+t0/500)*14*s,Y-24*s-z*52*s,(5+13*z)*s,0,7);g.fill()}}
    else{const s=.5+1.1*q*q,Y=VP+4+18*q;glowAt(W/2,Y-10,90*s,'rgba(255,170,80,.45)');Bx(W/2-44*s,Y-34*s,88*s,36*s,'#e8e4d0');Bx(W/2-44*s,Y-42*s,88*s,9*s,'#d8803a');for(let i=0;i<3;i++)Bx(W/2-40*s+i*28*s,Y-26*s,24*s,28*s,['#dfe3e2','#4f8a62','#3f6c9c'][i])}
    // แผงสองข้างหรือราวกั้น ไหลเข้าหา
    for(let i=9;i>=0;i--){const z=((i/9)+(d/3200)%(1/9))*1.25,p=pr(z);if(p.y>H+50)continue;for(const s of[-1,1]){const X=W/2+s*138*p.s;if(dike){const u=(i*7+(s>0?3:0))%5,Q=W/2+s*(176+u*12)*p.s;Bx(Q-3*p.s,p.y-64*p.s,5*p.s,66*p.s,'#2a2018');if(u%2){Bx(Q-26*p.s,p.y-66*p.s,52*p.s,5*p.s,'#33281e');Bx(Q-22*p.s,p.y-61*p.s,3*p.s,30*p.s,'#241b14')}else Bx(Q-14*p.s,p.y-40*p.s,28*p.s,4*p.s,'#33281e');Bx(Q-12*p.s,p.y+1*p.s,24*p.s,1.6*p.s,'rgba(130,170,180,.35)')}
      else if(dry){for(let j=0;j<7;j++){const a=(j-3)*7*p.s,hh=(88+(j*37%5)*9)*p.s,sw=Math.sin(t0/700+i+j)*4*p.s;Bx(X+s*16*p.s+a,p.y-hh,3.4*p.s,hh,j%2?'#5a7a34':'#6e8a3e');g.strokeStyle=j%2?'#7a9a48':'#8aa858';g.lineWidth=2.2*p.s;g.beginPath();g.moveTo(X+s*16*p.s+a,p.y-hh*.92);g.quadraticCurveTo(X+s*16*p.s+a+(j%2?9:-9)*p.s+sw,p.y-hh*1.16,X+s*16*p.s+a+(j%2?20:-20)*p.s+sw,p.y-hh*.9);g.stroke()}}
      else if(road){Bx(X-4*p.s,p.y-26*p.s,8*p.s,26*p.s,'#6a747c');Bx(X-3*p.s,p.y-24*p.s,6*p.s,6*p.s,'#ff9a40')}
      else if(ind){const w=70*p.s;Bx(s<0?X-w:X,p.y-120*p.s,w,120*p.s,i%2?'#4a2e1c':'#553522');Bx(X-(s<0?3:0)*p.s,p.y-120*p.s,3*p.s,120*p.s,'#2e1c10');Bx(X-(s<0?0:6)*p.s,p.y-44*p.s,6*p.s,5*p.s,'#a8703c');Bx(X-(s<0?-1:5)*p.s,p.y-40*p.s,3*p.s,40*p.s,'#8a5a30');if(i%3===0){glowAt(X-s*2,p.y-86*p.s,44*p.s,'rgba(255,196,110,.5)');Bx(X-s*4*p.s-4*p.s,p.y-94*p.s,8*p.s,11*p.s,'#ffe0a0')}}
      else{const C=['#3f6c9c','#c86a3a','#4f8a62','#8a4a7a','#c8a23a'][(i+(s>0)*2+(d/3200*9|0)*0)%5],w=64*p.s;Bx(s<0?X-w:X,p.y-70*p.s,w,16*p.s,C);Bx(s<0?X-w:X,p.y-54*p.s,w,5*p.s,'#e8e0cc');Bx(s<0?X-w:X,p.y-30*p.s,w,30*p.s,'#3a2c24');Bx(X-(s<0?4:0)*p.s,p.y-70*p.s,4*p.s,70*p.s,'#7c868c');if(i%2)glowAt(X-s*4,p.y-78*p.s,34*p.s,'rgba(255,190,96,.55)')}}}
    // เส้นเลน เงาสะท้อน
    for(let i=0;i<9;i++){const p=pr(((i/9)+(d/2400)%(1/9))*1.2);for(const s of[-.5,.5])Bx(W/2+s*74*p.s-1,p.y,2*p.s+1,10*p.s,dike?'rgba(220,200,160,.16)':ind?'rgba(255,214,150,.3)':'rgba(200,210,235,.28)');if(i%3===0&&!ind&&!dike)Bx(W/2+(i%2?-1:1)*40*p.s,p.y,44*p.s,3*p.s,'rgba(255,190,110,.18)')}
    rows.map(R=>({R,z:1-(R.at-d)/2300})).filter(a=>a.z>0&&a.z<1.3).sort((a,b)=>a.z-b.z).forEach(a=>{const p=pr(a.z);if(p.y<=PY+6)a.R.o.forEach(o=>obst(o,p))});
    runner(x,PY,f);rows.map(R=>({R,z:1-(R.at-d)/2300})).filter(a=>a.z>0&&a.z<1.3).forEach(a=>{const p=pr(a.z);if(p.y>PY+6)a.R.o.forEach(o=>obst(o,p))});
    if(ind||dry){for(let i=0;i<16;i++){const X=(i*53+Math.sin(t0/900+i)*20+W)%W,Y=(i*61+t0*.03)%H;Bx(X,Y,1.5,1.5,'rgba(255,236,200,.35)')}}
    else{g.strokeStyle='rgba(185,205,240,.4)';g.lineWidth=1;g.beginPath();for(let i=0;i<46;i++){const X=(i*71+t0*.05)%W,Y=(i*97+t0*.62)%H;g.moveTo(X,Y);g.lineTo(X-3,Y+13)}g.stroke()}if(stun>0){g.fillStyle='rgba(214,40,60,.22)';g.fillRect(-6,0,W+12,H)}
    Bx(0,0,W,7,'#0a0d14');Bx(0,0,W*q,7,'#6fd8a4');g.restore()}
  const ui=()=>{const s=Math.max(0,Math.ceil(left/1000/TS()));tb.innerHTML=timerBar(left,total,'ไปแล้ว '+Math.min(100,Math.round(d/len*100))+'% · เหลือ '+s+' วินาที'+(hits?' · ชน '+hits:''))};
  c.act=m=>{if(c.over)return;const a=lane;if(m==='l')lane=Math.max(0,lane-1);if(m==='r')lane=Math.min(2,lane+1);if(a!==lane)env.sfx('click')};
  cv.addEventListener('pointerdown',e=>{const b=cv.getBoundingClientRect();c.act(e.clientX-b.left<b.width/2?'l':'r')});
  const key=e=>{if(!el.isConnected||c.over)return document.removeEventListener('keydown',key);if(e.key==='ArrowLeft')c.act('l');if(e.key==='ArrowRight')c.act('r')};document.addEventListener('keydown',key);
  let k=0;c.loop(dt=>{left-=dt;t0+=dt;shake=Math.max(0,shake-dt);const a=d;if(stun>0){stun-=dt;d+=dt*.18}else d+=dt;x+=(LX(lane)-x)*Math.min(1,dt/62);
    rows.forEach(R=>{if(!R.hit&&a<R.at&&d>=R.at&&R.o.some(o=>Math.abs(LX(o.l)-x)<40)){R.hit=1;hits++;stun=760+120*L;shake=300;env.sfx('bad')}});
    draw();if(d>=len){ui();return c.end('win')}if(left<=0){left=0;ui();return c.end('fail')}if(++k%6===0)ui()});ui();draw();
  c.state=()=>({type:'run',lane,d,len,left,hits,over:c.over,next:(rows.find(R=>R.at>d+60)||{o:[]}).o.map(o=>o.l),dist:((rows.find(R=>R.at>d+60)||{at:1e9}).at-d)});
  c.solve=stay=>{d=len;c.end('win');if(!stay)c.ok()};c.fail=stay=>{left=0;c.end('fail');if(!stay)c.ok()};return c}

// ---------- ซีซั่น 3: ปุ่ม "ไม่จับเวลา" ใช้ร่วมกันสามแบบ จำในเครื่อง (dormcase_calm) เวลาเดินเมื่อผู้เล่นขยับเท่านั้น ----------
let CALM=(()=>{try{return localStorage.getItem('dormcase_calm')==='1'}catch(e){return false}})();
const calmBtn=()=>`<button class="mgcalm" data-m="calm" aria-pressed="${CALM}">${CALM?'กำลังเล่นแบบไม่จับเวลา':'จับเวลาอยู่ แตะเพื่อเล่นแบบไม่จับเวลา'}</button>`;
function calmFlip(el){CALM=!CALM;try{localStorage.setItem('dormcase_calm',CALM?'1':'0')}catch(e){}const b=el.querySelector('.mgcalm');if(b)b.outerHTML=calmBtn()}

// ---------- j) แผงรับสาย: ถามให้ได้ข้อมูลครบก่อนเงินถูกส่งต่อจนหมดทาง หลายสายพร้อมกันได้ ----------
// cfg = {time วินาทีที่เงินใช้เดินทั้งทาง, hops:[ป้าย...], lines:[{n,ini,sum,open,facts:[[k,ป้าย]],asks:[{l,a,f?}]}]} · f = ข้อมูลที่ได้ ไม่มี f = ถามแล้วเสียเวลา
function line(el,sp,env){const r=rng(sp.seed),L=sp.lvl,cf=sp.cfg||{},hops=cf.hops||['บัญชีแรก','ทอดที่สอง','ทอดที่สาม','ถอนออก'],total=((cf.time||46)-3*L)*1000;
  const LB=cf.lab||{};const Ls=(cf.lines||[]).map(q=>({...q,left:total,got:{},used:{},log:[['lc',q.open]],deck:shuffle(q.asks.map((a,i)=>i),r),busy:0,done:0}));let cur=0,msg='';const c=base(el,sp,env);
  const need=q=>q.facts.length,have=q=>Object.keys(q.got).length;
  shell(el,sp,`${calmBtn()}<div class="mgltabs"></div><div class="mgt"></div><div class="mghops"></div><div class="mglog" aria-live="polite"></div><div class="mgfacts"></div><div class="mgasks"></div><p class="mgmsg" aria-live="polite"></p>`);
  const $=s=>el.querySelector(s);
  // สามคำถามบนจอเสมอ มีอย่างน้อยหนึ่งข้อที่ได้ข้อมูลที่ยังขาด
  const hand=q=>{const rest=q.deck.filter(i=>!q.used[i]&&!(q.asks[i].f&&q.got[q.asks[i].f]));const h=rest.slice(0,3);if(!h.some(i=>q.asks[i].f)){const g=rest.find(i=>q.asks[i].f);if(g!=null)h[h.length?h.length-1:0]=g}return h};
  function bar(){const q=Ls[cur],p=1-q.left/total,n=hops.length;$('.mgt').innerHTML=timerBar(q.left,total,(q.done?LB.done||'อายัดทันแล้ว':CALM?LB.calm||'เงินขยับเมื่อคุณถาม':LB.run||'เงินกำลังเดินทาง')+' · '+(LB.sum==null?'ยอด ':LB.sum)+q.sum);
    $('.mghops').innerHTML=`<i style="left:${(p*100).toFixed(1)}%"></i>`+hops.map((t,i)=>`<span class="${p*(n-1)>=i-.02?'on':''}">${esc(t)}</span>`).join('');
    $('.mgltabs').innerHTML=Ls.length<2?'':Ls.map((z,i)=>`<button data-m="t${i}" class="${i===cur?'on':''} ${z.done?'ok':z.left<total*.35?'low':''}" aria-pressed="${i===cur}"><b>${esc(z.n)}</b><small>${z.done?'เรียบร้อย':have(z)+'/'+need(z)+' ข้อ'}</small></button>`).join('')}
  function full(){const q=Ls[cur];bar();$('.mglog').innerHTML=q.log.slice(-4).map(x=>`<p class="${x[0]}">${x[0]==='lc'?`<b>${esc(q.n)}</b> `:''}${esc(x[1])}</p>`).join('');
    $('.mgfacts').innerHTML=q.facts.map(f=>`<span class="${q.got[f[0]]?'on':''}">${q.got[f[0]]?'✓ ':''}${esc(f[1])}</span>`).join('');
    $('.mgasks').innerHTML=q.done?`<p class="mgmsg">สายนี้เรียบร้อยแล้ว</p>`:hand(q).map(i=>`<button class="act" data-m="a${i}" ${q.busy>0?'disabled':''}>${esc(q.asks[i].l)}</button>`).join('');$('.mgmsg').textContent=msg}
  const lose=()=>{if(Ls.some(q=>!q.done&&q.left<=0)){full();c.end('fail');return true}};
  c.act=m=>{if(c.over)return;if(m==='calm'){calmFlip(el);Ls.forEach(q=>q.busy=0);return full()}
    if(m[0]==='t'){cur=+m.slice(1);msg='';env.sfx('click');return full()}
    if(m[0]!=='a')return;const q=Ls[cur],i=+m.slice(1),a=q.asks[i];if(!a||q.done||q.busy>0||q.used[i])return;q.used[i]=1;q.log.push(['lm',a.l],['lc',a.a]);
    if(a.f){q.got[a.f]=1;msg='ได้ข้อมูลเพิ่มหนึ่งข้อ';env.sfx('click');q.busy=CALM?0:900;if(CALM)q.left-=total*.055}else{msg=LB.bad||'คำถามนี้ไม่ช่วยให้อายัดได้เร็วขึ้น';env.sfx('bad');q.busy=CALM?0:2400;q.left-=total*(CALM?.17:.06)}
    if(have(q)>=need(q)){q.done=1;msg=LB.sent||'ส่งคำขออายัดของสายนี้แล้ว';env.sfx('clue');if(Ls.every(z=>z.done)){full();return c.end('win')}cur=Ls.findIndex(z=>!z.done)}
    if(!lose())full()};
  let k=0;c.loop(dt=>{if(CALM)return;let re=0;Ls.forEach(q=>{if(q.done)return;q.left-=dt/(Ls.length>1?1.35:1);if(q.busy>0){q.busy-=dt;if(q.busy<=0&&q===Ls[cur])re=1}});if(lose())return;if(re)full();else if(++k%6===0)bar()});full();
  c.state=()=>({type:'line',cur,calm:CALM,lines:Ls.map(q=>({left:q.left,have:have(q),need:need(q),done:q.done})),over:c.over});
  c.solve=stay=>{let g=0;while(!c.over&&g++<99){const q=Ls[cur];q.busy=0;const i=hand(q).find(i=>q.asks[i].f);c.act('a'+i)}if(!stay)c.ok()};c.fail=stay=>{Ls[cur].left=0;lose();if(!stay)c.ok()};return c}

// ---------- k) หารอยต่อ: แตะจุดที่เสียงถูกตัดมาต่อกัน ดูจากเสียงพื้นหลังที่เปลี่ยนกะทันหัน ----------
// cfg = {seg:[คำในแต่ละท่อน], time, miss จำนวนครั้งที่แตะพลาดได้, bg:[ป้ายเสียงพื้นหลังของแต่ละท่อน]?}
function splice(el,sp,env){const r=rng(sp.seed),L=sp.lvl,cf=sp.cfg||{},SG=cf.seg||['','',''],n=SG.length,total=((cf.time||50)-4*L)*1000,W=320,H=150,miss0=(cf.miss||4)-(L>1?1:0);
  // ความยาวท่อนสุ่ม ระดับและความถี่ของเสียงพื้นต่างกันชัดระหว่างท่อนที่ติดกัน
  const w=[...Array(n)].map(()=>.7+r()*.8),sum=w.reduce((a,b)=>a+b,0),cut=[];let x=0;w.forEach((v,i)=>{x+=v/sum;if(i<n-1)cut.push(x)});
  const fl=[];for(let i=0;i<n;i++)fl.push({lv:(i%2?.30:.09)+r()*.05-(L*.012)*(i%2),hz:i%2?1.9+r()*.5:.7+r()*.3});
  const segOf=u=>{let i=0;while(i<n-1&&u>cut[i])i++;return i},noise=[...Array(W)].map(()=>r()),voice=[...Array(W)].map((_,i)=>{const u=i/W;return Math.max(0,Math.sin(u*37+r()*.4)*Math.sin(u*11+2))*(.5+.5*r())});
  const found={};let left=total,miss=miss0,ph=0,msg='',bad=[];const c=base(el,sp,env);
  shell(el,sp,`${calmBtn()}<div class="mgt"></div><canvas class="mgcv mgwave" aria-label="คลื่นเสียงยาวหนึ่งแถบ"></canvas><div class="mgsegs"></div><div class="mgrun"><button class="act" data-m="l">เลื่อนเส้นไปซ้าย</button><button class="act" data-m="r">เลื่อนเส้นไปขวา</button></div><button class="act primary mgbig" data-m="cut">ตัดตรงเส้นนี้</button><p class="mgmsg" aria-live="polite"></p>`);
  const cv=el.querySelector('.mgcv'),g=hidpi(cv,W,H);cv.style.touchAction='manipulation';let pos=.5;
  function draw(){g.fillStyle='#071318';g.fillRect(0,0,W,H);g.fillStyle='#12303a';for(let i=1;i<8;i++)g.fillRect(i*40,0,1,H);
    for(let i=0;i<W;i+=2){const u=i/W,s=fl[segOf(u)],a=voice[i]*.62,b=s.lv*(.65+.35*Math.abs(Math.sin(i*s.hz)))*(.8+.4*noise[i]);g.fillStyle='#2d7f78';g.fillRect(i,H/2-(b)*H*.5,1.5,b*H);if(a>.06){g.fillStyle='#9ff0dc';g.fillRect(i,H/2-a*H*.5,1.4,a*H)}}
    cut.forEach((u,i)=>{if(found[i]){g.fillStyle='#ffb45a';g.fillRect(u*W-1,0,2.5,H)}});bad.forEach(u=>{g.fillStyle='rgba(255,90,74,.55)';g.fillRect(u*W-1,H-16,2,16)});
    g.fillStyle='rgba(255,255,255,.35)';g.fillRect(ph*W,0,1,H);g.fillStyle='#ffffff';g.fillRect(pos*W-1,0,2,H);g.beginPath();g.moveTo(pos*W-6,0);g.lineTo(pos*W+6,0);g.lineTo(pos*W,9);g.fill()}
  const nF=()=>Object.keys(found).length;
  function ui(){const s=Math.max(0,Math.ceil(left/1000/TS()));el.querySelector('.mgt').innerHTML=timerBar(left,total,'เจอรอยต่อ '+nF()+'/'+cut.length+' · พลาดได้อีก '+miss+(CALM?'':' · เหลือ '+s+' วินาที'));el.querySelector('.mgmsg').textContent=msg;
    el.querySelector('.mgsegs').innerHTML=SG.map((t,i)=>{const op=(i===0||found[i-1])&&(i===n-1||found[i]);return `<span class="${op?'on':''}">${op?esc(t):'ยังแยกไม่ออก'}</span>`}).join('')}
  function tryCut(){const i=cut.findIndex((u,i)=>!found[i]&&Math.abs(u-pos)<.032);if(i>=0){found[i]=1;msg='ตรงนี้เสียงพื้นหลังเปลี่ยนทันที';env.sfx('click');if(nF()>=cut.length){draw();ui();return c.end('win')}}
    else{miss--;bad.push(pos);msg=cut.some((u,i)=>found[i]&&Math.abs(u-pos)<.032)?'ตรงนี้ตัดไปแล้ว':'ตรงนี้เสียงพื้นหลังต่อเนื่องกัน ไม่ใช่รอยต่อ';env.sfx('bad');if(miss<0){miss=0;draw();ui();return c.end('fail')}}draw();ui()}
  c.act=m=>{if(c.over)return;if(m==='calm'){calmFlip(el);return ui()}if(m==='l'||m==='r'){pos=Math.min(.985,Math.max(.015,pos+(m==='l'?-.02:.02)));return draw()}if(m==='cut')tryCut()};
  cv.addEventListener('pointerdown',e=>{if(c.over)return;const b=cv.getBoundingClientRect();pos=Math.min(.985,Math.max(.015,(e.clientX-b.left)/b.width));draw()});
  let k=0;c.loop(dt=>{ph=(ph+dt/5200)%1;if(!CALM){left-=dt;if(left<=0){left=0;ui();return c.end('fail')}}draw();if(++k%8===0&&!CALM)ui()});draw();ui();
  c.state=()=>({type:'splice',cuts:cut,pos,found:nF(),miss,left,calm:CALM,over:c.over});c.solve=stay=>{cut.forEach((u,i)=>{if(!c.over&&!found[i]){pos=u;tryCut()}});if(!stay)c.ok()};c.fail=stay=>{left=0;c.end('fail');if(!stay)c.ok()};return c}

// ---------- l) อายัดให้ทัน: เงินหลายก้อนวิ่งตามเส้นทีละทอด วางตัวอายัดดักหน้า ----------
// cfg = {time ต่อหนึ่งทอด (วินาที), holds, packs จำนวนก้อน, cols ชั้นของบัญชี, unit ยอดต่อก้อน}
function flow(el,sp,env){const r=rng(sp.seed),L=sp.lvl,cf=sp.cfg||{},W=320,H=250,cols=cf.cols||5,rows=3,packs=cf.packs||6,step=((cf.time||3.4)-.35*L)*1000,unit=cf.unit||80000;
  const X=q=>28+q*(W-56)/cols,Y=y=>50+y*75,key=(q,y)=>q+'.'+y;
  // ทางของแต่ละก้อน: เริ่มจากบัญชีแรก แยกแล้วมารวมกันที่ชั้นกลางเสมอ จึงมีจุดที่ดักได้หลายก้อน
  const hub=1+(r()*(cols-2)|0)+(cols>4?1:0),hy=[r()*3|0,r()*3|0],P=[...Array(packs)].map((_,i)=>{const p=[1];for(let q=1;q<=cols;q++){let y=q===Math.min(hub,cols-1)?hy[i%2]:Math.max(0,Math.min(2,p[q-1]+(r()*3|0)-1));p.push(y)}return{p,delay:Math.floor(i/2),at:-1,st:'wait'}});
  // ทำให้ทุกทอดขยับได้ไม่เกินหนึ่งแถวก่อนถึงจุดรวม
  P.forEach(a=>{const h=Math.min(hub,cols-1);for(let q=h-1;q>=1;q--)if(Math.abs(a.p[q]-a.p[q+1])>1)a.p[q]=1;if(h===1)a.p[0]=1;for(let q=h+1;q<=cols;q++)if(Math.abs(a.p[q]-a.p[q-1])>1)a.p[q]=1});
  const need=Math.ceil(packs*(cf.need||.66)),H0=(cf.holds||3)+(L>1?0:1);let holds=H0,tick=0,t=0,caught=0,gone=0,msg='แต่ละก้อนมีเส้นประบอกทอดถัดไป ดักที่ปลายเส้นประ';const held={},c=base(el,sp,env);
  shell(el,sp,`${calmBtn()}<div class="mgt"></div><canvas class="mgcv" aria-label="ผังเงินวิ่ง"></canvas><div class="mgflow"></div><p class="mgmsg" aria-live="polite"></p>`);
  const cv=el.querySelector('.mgcv'),g=hidpi(cv,W,H);cv.style.touchAction='manipulation';
  const fmt=v=>String(v).replace(/\B(?=(\d{3})+$)/g,','),used=new Set();P.forEach(a=>{for(let q=0;q<cols;q++)used.add(q+'.'+a.p[q]+'.'+a.p[q+1])});for(let q=0;q<cols;q++)for(let y=0;y<3;y++)if(r()<.35){const z=Math.max(0,Math.min(2,y+(r()*3|0)-1));if(q||y===1)used.add(q+'.'+y+'.'+z)}
  function draw(){g.fillStyle='#071318';g.fillRect(0,0,W,H);g.lineWidth=2;used.forEach(k=>{const[q,a,b]=k.split('.').map(Number);g.strokeStyle='#1d4650';g.beginPath();g.moveTo(X(q),Y(a));g.lineTo(X(q+1),Y(b));g.stroke()});
    g.setLineDash([5,5]);P.forEach(a=>{if(a.st==='go'&&a.at<cols){g.strokeStyle='#ffb45a';g.lineWidth=2.5;g.beginPath();g.moveTo(X(a.at),Y(a.p[a.at]));g.lineTo(X(a.at+1),Y(a.p[a.at+1]));g.stroke()}});g.setLineDash([]);
    for(let q=0;q<=cols;q++)for(let y=0;y<3;y++){if(q===0&&y!==1)continue;const k=key(q,y),h=held[k],ex=q===cols;g.fillStyle=h?'#1f7a6a':ex?'#4a1f24':'#10303a';g.strokeStyle=h?'#7af0d4':ex?'#ff7a6a':'#3c7f8a';g.lineWidth=2;g.beginPath();g.arc(X(q),Y(y),15,0,7);g.fill();g.stroke();if(h){g.fillStyle='#eafff8';g.font=font(13,'bold');g.textAlign='center';g.fillText('หยุด',X(q),Y(y)+4)}}
    g.textAlign='center';g.font=font(11);g.fillStyle='#a9c4c6';g.fillText('ต้นทาง',X(0),Y(1)+32);g.fillText('ออกเป็นเงินสด',X(cols)-14,20);
    const u=CALM?0:Math.min(1,t/step),E=u*u*(3-2*u),n={};P.forEach(a=>{if(a.st!=='go')return;const x0=X(a.at),y0=Y(a.p[a.at]),x1=X(a.at+1),y1=Y(a.p[a.at+1]),k=a.at+'.'+a.p[a.at]+'.'+a.p[a.at+1],d=(n[k]=(n[k]||0)+1)-1,x=x0+(x1-x0)*E,y=y0+(y1-y0)*E-d*9;g.fillStyle='#ffd06a';g.beginPath();g.arc(x,y,7,0,7);g.fill();g.strokeStyle='#4a3208';g.lineWidth=1.5;g.stroke()});g.textAlign='left'}
  function ui(){el.querySelector('.mgt').innerHTML=timerBar(CALM?step:step-t,step,'หยุดได้ '+fmt(caught*unit)+' · หลุดไป '+fmt(gone*unit)+' · ต้องหยุดให้ได้ '+fmt(need*unit));
    el.querySelector('.mgflow').innerHTML=`<p>ตัวอายัดเหลือ <b>${holds}</b> · แตะบัญชีที่อยู่ปลายเส้นประเพื่อวาง</p>${CALM?'<button class="act primary" data-m="step">ปล่อยให้เงินขยับหนึ่งทอด</button>':''}`;el.querySelector('.mgmsg').textContent=msg}
  function hop(){tick++;t=0;P.forEach(a=>{if(a.st==='wait'&&tick>a.delay){a.st='go';a.at=0;return}if(a.st!=='go')return;a.at++;const k=key(a.at,a.p[a.at]);if(held[k]){a.st='held';caught++;env.sfx('clue');msg='หยุดเงินได้หนึ่งก้อน'}else if(a.at>=cols){a.st='out';gone++;env.sfx('bad');msg='มีก้อนหนึ่งถูกถอนออกไปแล้ว'}});
    if(caught>=need){draw();ui();return c.end('win')}if(gone>packs-need){draw();ui();return c.end('fail')}}
  function put(q,y){const k=key(q,y);if(c.over||held[k]||holds<=0)return;if(q===0){msg='บัญชีต้นทางอยู่คนละศูนย์ อายัดจากตรงนี้ไม่ได้';return ui()}if(q===cols){msg='ปลายทางนี้เป็นตู้ถอนเงิน ต้องดักก่อนถึง';return ui()}held[k]=1;holds--;msg='วางตัวอายัดแล้ว ก้อนที่มาถึงจะหยุดตรงนี้';env.sfx('click');draw();ui()}
  c.act=m=>{if(c.over)return;if(m==='calm'){calmFlip(el);t=0;draw();return ui()}if(m==='step'&&CALM){hop();if(!c.over){draw();ui()}}};
  cv.addEventListener('pointerdown',e=>{const b=cv.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*W,y=(e.clientY-b.top)/b.height*H;let bq=null,bd=30;for(let q=0;q<=cols;q++)for(let z=0;z<3;z++){if(q===0&&z!==1)continue;const d=Math.hypot(X(q)-x,Y(z)-y);if(d<bd){bd=d;bq=[q,z]}}if(bq)put(...bq)});
  let k=0;hop();c.loop(dt=>{if(!CALM){t+=dt;if(t>=step){hop();if(c.over)return;ui()}}draw();if(++k%6===0&&!CALM)ui()});draw();ui();
  // จุดที่ดักได้มากที่สุดของก้อนที่ยังไม่ผ่าน
  const best=()=>{const n={};P.forEach(a=>{if(a.st==='held'||a.st==='out')return;for(let q=Math.max(1,a.at+1);q<cols;q++){const k=key(q,a.p[q]);if(!held[k])n[k]=(n[k]||0)+1}});return Object.keys(n).sort((a,b)=>n[b]-n[a])[0]};
  c.state=()=>({type:'flow',holds,caught,gone,need,packs,tick,calm:CALM,best:best(),over:c.over,xy:k=>{const[q,y]=k.split('.').map(Number);return[X(q)/W,Y(y)/H]}});
  c.solve=stay=>{let z=0;while(!c.over&&z++<60){const covered=P.filter(a=>a.st==='held'||(a.st!=='out'&&a.p.some((y,q)=>q>a.at&&q<cols&&held[key(q,y)]))).length;if(holds>0&&covered<packs){const b=best();if(b)put(...b.split('.').map(Number))}hop()}if(!stay)c.ok()};c.fail=stay=>{gone=packs;if(!c.over)c.end('fail');if(!stay)c.ok()};return c}

// ---------- m) เคาะตอบ: ฟังจังหวะสั้นยาวในท่อ แล้วเคาะให้เหมือน หยุดเมื่อมีเงาคนเดินผ่าน ----------
// cfg = {rounds, time, miss จำนวนครั้งที่ผิดได้} · ไม่จับเวลา: จังหวะค้างให้อ่าน ไม่มีเงาคน
function knock(el,sp,env){const r=rng(sp.seed),L=sp.lvl,cf=sp.cfg||{},R=cf.rounds||3,total=((cf.time||70)-5*L)*1000,miss0=cf.miss||3,W=320,H=170;
  const mk=n=>{let p;do{p=[...Array(n)].map(()=>r()<.5?0:1)}while(p.every(x=>x===p[0]));return p},P=[...Array(R)].map((_,i)=>mk(3+i+(L>1?1:0)));
  // เงาคนเดินผ่าน: เตือนก่อนหนึ่งวินาที แล้วอยู่สองวินาที
  let n=0,got=[],left=total,miss=miss0,msg='ฟังก่อน แล้วค่อยเคาะ',mode='play',ph=0,hit=0,hitL=0,gt=5200+r()*2600,g0=0,said=-1,lock=0;const c=base(el,sp,env);
  shell(el,sp,`${calmBtn()}<div class="mgt"></div><canvas class="mgcv" aria-label="ท่อน้ำและเงาคนเดิน"></canvas><p class="mgh mgkn" aria-live="polite"></p><div class="mgrun"><button class="act primary" data-m="s">เคาะสั้น</button><button class="act primary" data-m="l">เคาะยาว</button></div><button class="act" data-m="again">ฟังอีกรอบ</button><p class="mgmsg" aria-live="polite"></p>`);
  const cv=el.querySelector('.mgcv'),g=hidpi(cv,W,H),$=q=>el.querySelector(q),STEP=[430,860],GAP=230,dur=()=>P[n].reduce((a,x)=>a+STEP[x]+GAP,0);
  const guard=()=>CALM?0:gt<=0?2:gt<1000?1:0,mark=a=>a.map(x=>x?'━':'●').join(' ');
  // ช่วงที่กำลังดังอยู่ของจังหวะตัวอย่าง: คืนลำดับ หรือ -1 ตอนเว้น
  const at=()=>{let t=ph;for(let i=0;i<P[n].length;i++){if(t<STEP[P[n][i]])return i;t-=STEP[P[n][i]];if(t<GAP)return -1;t-=GAP}return -2};
  function draw(){const G=g.createLinearGradient(0,0,0,H);G.addColorStop(0,'#131a22');G.addColorStop(1,'#070b10');g.fillStyle=G;g.fillRect(0,0,W,H);
    for(let y=0;y<4;y++)for(let x=-1;x<9;x++){g.fillStyle=(x+y)%3?'#18222b':'#1b2731';g.fillRect(x*40+(y%2)*20+1,y*26+1,38,24)}
    const i=mode==='play'?at():-1,on=i>=0?1:0,k=Math.max(hit/260,on),sh=k>.05?Math.sin(performance.now()/14)*1.6*k:0;
    // ท่อแนวนอนกับข้อต่อ
    const pg=g.createLinearGradient(0,112+sh,0,146+sh);pg.addColorStop(0,'#5a6a70');pg.addColorStop(.25,'#a9bcc0');pg.addColorStop(.6,'#5c6d73');pg.addColorStop(1,'#26323a');g.fillStyle=pg;g.fillRect(0,112+sh,W,34);
    for(const x of[46,160,274]){g.fillStyle='#3a474d';g.fillRect(x-9,107+sh,18,44);g.fillStyle='#8ea2a7';g.fillRect(x-9,111+sh,18,4)}
    // คลื่นที่วิ่งไปตามท่อ
    if(k>.05){const lg=on?P[n][i]:hitL,cx=on?40:160,col=on?'255,190,110':'140,230,200';for(let q=0;q<(lg?4:2);q++){const t=(performance.now()/420+q/4)%1;g.strokeStyle=`rgba(${col},${(1-t)*.7*k})`;g.lineWidth=2.5;g.beginPath();g.ellipse(cx,129+sh,16+t*(lg?150:70),10+t*24,0,0,7);g.stroke()}
      const gl=g.createRadialGradient(cx,129,2,cx,129,60);gl.addColorStop(0,`rgba(${col},${.55*k})`);gl.addColorStop(1,`rgba(${col},0)`);g.fillStyle=gl;g.fillRect(cx-60,69,120,120)}
    // ช่องแสงใต้ประตูกับเงาคน
    const gd=guard();g.fillStyle=gd===2?'#c9a25a':'#e8c47a';g.fillRect(0,96,W,4);if(gd){const u=gd===2?.18+.64*Math.min(1,-gt/2000):.02+.14*(1-gt/1000),x=u*W;g.fillStyle='rgba(4,6,9,.94)';g.fillRect(x-34,94,24,8);g.fillRect(x+6,94,24,8);g.beginPath();g.ellipse(x,44,17,20,0,0,7);g.fill();g.fillRect(x-30,60,60,38);
      g.fillStyle=gd===2?'#ff6a5a':'#ffd06a';g.font=font(13,'bold');g.textAlign='center';g.fillText(gd===2?'มีคนเดินผ่าน อย่าเคาะ':'เสียงฝีเท้าใกล้เข้ามา',x<W/2?W-86:86,20);g.textAlign='left'}}
  function ui(){const s=Math.max(0,Math.ceil(left/1000/TS()));$('.mgt').innerHTML=timerBar(left,total,'รอบ '+Math.min(n+1,R)+'/'+R+' · พลาดได้อีก '+miss+(CALM?'':' · เหลือ '+s+' วินาที'));
    const q=P[Math.min(n,R-1)];$('.mgkn').textContent=mode==='play'&&!CALM?'กำลังฟัง · '+q.length+' ครั้ง':(CALM?'ที่ได้ยิน '+mark(q)+' · ':'')+'ที่คุณเคาะ '+(got.length?mark(got)+' ':'')+'○ '.repeat(q.length-got.length).trim();$('.mgmsg').textContent=msg;
    el.querySelectorAll('[data-m=s],[data-m=l]').forEach(b=>b.disabled=mode==='play'&&!CALM);const a=$('[data-m=again]');if(a)a.disabled=mode==='play'&&!CALM}
  const replay=()=>{mode='play';ph=-500;got=[];said=-1};
  function slip(t){miss--;msg=t;env.sfx('bad');if(miss<0){miss=0;ui();return c.end('fail')}replay();ui()}
  c.act=m=>{if(c.over)return;if(m==='calm'){calmFlip(el);gt=5200;return ui()}if(m==='again'){if(!CALM)left-=1500;msg='ฟังอีกรอบ';replay();return ui()}if((m!=='s'&&m!=='l')||(mode==='play'&&!CALM))return;
    mode='you';if(guard()===2){gt=-2001;return slip('เงาหยุดอยู่หน้าประตู เขาได้ยิน เริ่มใหม่')}
    const v=m==='l'?1:0;hit=v?520:260;hitL=v;env.sfx('knock');got.push(v);if(P[n][got.length-1]!==v)return slip('จังหวะที่ '+got.length+' ไม่ตรง ฟังใหม่อีกครั้ง');
    if(got.length===P[n].length){n++;if(n>=R){n=R-1;ui();return c.end('win')}msg='ข้างล่างเคาะรับหนึ่งครั้ง แล้วเริ่มจังหวะใหม่';env.sfx('clue');replay()}ui()};
  let k=0;c.loop(dt=>{hit=Math.max(0,hit-dt);if(!CALM){left-=dt;gt-=dt;if(gt<-2000)gt=5600+r()*3600-600*L;if(left<=0){left=0;ui();return c.end('fail')}}
    if(mode==='play'){ph+=dt;if(ph>=0){const i=at();if(i>=0&&i!==said){said=i;env.sfx('knock')}if(i===-2){mode='you';msg=CALM?'':'ตาคุณ';ui()}}}draw();if(++k%6===0)ui()});replay();ui();draw();
  c.state=()=>({type:'knock',n,R,seq:P[Math.min(n,R-1)].slice(),got:got.slice(),mode,guard:guard(),miss,left,calm:CALM,over:c.over});
  c.solve=stay=>{gt=9e5;let z=0;while(!c.over&&z++<40){mode='you';c.act(P[n][got.length]?'l':'s')}if(!stay)c.ok()};c.fail=stay=>{left=0;c.end('fail');if(!stay)c.ok()};return c}

// ---------- n) ลมหายใจที่ซ้ำ: เทปวิ่งผ่านเส้นกลาง แตะเฉพาะลมหายใจที่รูปเหมือนต้นแบบทุกจุด ----------
// cfg = {copies จำนวนที่ถูกก๊อบ, need ต้องจับให้ได้, lives, sec เวลาหนึ่งรอบเทป} · ไม่จับเวลา: เทปหยุดรอทีละลมหายใจ
function breath(el,sp,env){const r=rng(sp.seed),L=sp.lvl,cf=sp.cfg||{},CP=cf.copies||5,need=Math.min(CP,cf.need||4),n=CP+6+(L>1?1:0),lap=((cf.sec||14)+4-L)*1000,step=lap/n,LAPS=3,W=320,H=176,miss0=cf.lives||3;
  const mk=()=>[...Array(9)].map((_,i)=>Math.max(.08,Math.min(1,(.25+.75*r())*(i===0||i===8?.35:1)))),dif=(a,b)=>a.reduce((t,v,i)=>t+Math.abs(v-b[i]),0),REF=mk();
  const other=()=>{let a,z=0;do{a=mk()}while((dif(a,REF)<2.1-.25*L)&&z++<60);return a};
  const ord=shuffle([...Array(n)].map((_,i)=>i<CP?1:0),r),B=ord.map(k=>({c:k,sh:k?REF:other(),st:''})),vo=[...Array(64)].map(()=>.2+.8*r());
  let t=-900,miss=miss0,laps=0,msg='จำรูปต้นแบบมุมซ้ายไว้ก่อน',flash=0,fc='';const c=base(el,sp,env);
  shell(el,sp,`${calmBtn()}<div class="mgt"></div><canvas class="mgcv mgwave" aria-label="เทปเสียงวิ่งผ่านเส้นกลาง"></canvas><button class="act primary mgbig" data-m="hit">ลมหายใจนี้ซ้ำ</button><button class="act" data-m="no">อันนี้ไม่ซ้ำ ผ่านไป</button><p class="mgmsg" aria-live="polite"></p>`);
  const cv=el.querySelector('.mgcv'),g=hidpi(cv,W,H),nF=()=>B.filter(b=>b.st==='ok').length,at=()=>{const i=Math.round(t/step-.5);return i>=0&&i<n&&Math.abs(t-(i+.5)*step)<step*.40?i:-1},PX=150;
  const shape=(a,x,y,w,h,col)=>{g.fillStyle=col;g.beginPath();g.moveTo(x,y);const P=a.map((v,i)=>[x+w*(i+.5)/9,v*h]);P.forEach(([X,Y],i)=>{const q=i?P[i-1]:[x,0];g.quadraticCurveTo(q[0],y-q[1],(q[0]+X)/2,y-(q[1]+Y)/2)});g.lineTo(x+w,y);for(let i=8;i>=0;i--){const[X,Y]=P[i],q=i<8?P[i+1]:[x+w,0];g.quadraticCurveTo(q[0],y+q[1],(q[0]+X)/2,y+(q[1]+Y)/2)}g.closePath();g.fill()};
  function draw(){const G=g.createLinearGradient(0,0,0,H);G.addColorStop(0,'#0c1a22');G.addColorStop(1,'#060d12');g.fillStyle=G;g.fillRect(0,0,W,H);g.fillStyle='#10252e';g.fillRect(0,56,W,H-56);for(let i=0;i<9;i++){g.fillStyle='#17323c';g.fillRect((((i*40-t*PX/step)%360)+360)%360-20,56,1,H-56)}
    const y=116,i0=at();
    for(let i=-1;i<=n;i++){const cx=W/2+((i+.5)*step-t)*PX/step;if(cx<-120||cx>W+120)continue;
      // คำพูดระหว่างลมหายใจ
      for(let k=0;k<14;k++){const x=cx+42+k*5,h=vo[(i*14+k+640)%64]*30;g.fillStyle='#2b6f70';g.fillRect(x,y-h,3,h*2)}
      const b=B[i];if(!b)continue;const on=i===i0&&!b.st,col=b.st==='ok'?'#7af0c0':b.st==='bad'?'#c8564a':on?'#ffd58a':'#c9924a';if(on){g.fillStyle='rgba(255,200,120,.10)';g.fillRect(cx-40,60,80,H-64)}shape(b.sh,cx-34,y,68,40,col);if(b.st==='ok'){g.fillStyle='#7af0c0';g.font=font(12,'bold');g.textAlign='center';g.fillText('ซ้ำ',cx,H-6)}}
    g.fillStyle='#ffffff';g.fillRect(W/2-1,58,2,H-60);g.beginPath();g.moveTo(W/2-6,56);g.lineTo(W/2+6,56);g.lineTo(W/2,65);g.fill();
    g.fillStyle='#091419';g.fillRect(0,0,W,54);g.fillStyle='#24424b';g.fillRect(0,54,W,2);shape(REF,12,27,68,18,'#ffd58a');g.textAlign='left';g.font=font(12);g.fillStyle='#a9c4c6';g.fillText('ลมหายใจต้นแบบ',90,24);g.fillText('จากสายจริงของคุณ',90,42);
    for(let k=0;k<CP;k++){g.beginPath();g.arc(W-16-k*18,27,6,0,7);g.fillStyle=k<nF()?'#7af0c0':'#1d3a42';g.fill()}
    if(flash>0){g.fillStyle=fc==='ok'?`rgba(122,240,192,${flash/900})`:`rgba(255,90,74,${flash/900})`;g.fillRect(0,56,W,H-56)}}
  function ui(){el.querySelector('.mgt').innerHTML=timerBar(CALM?1:Math.max(0,lap*LAPS-laps*lap-Math.max(0,t)),CALM?1:lap*LAPS,'จับได้ '+nF()+'/'+need+' · พลาดได้อีก '+miss+(CALM?'':' · เทปรอบ '+Math.min(LAPS,laps+1)+'/'+LAPS));el.querySelector('.mgmsg').textContent=msg;const b=el.querySelector('[data-m=no]');if(b)b.style.display=CALM?'':'none'}
  const go=()=>{let i=Math.floor(t/step);t=(i+1.5)*step;if(t>=lap){t=.5*step;laps++}};
  function slip(m){miss--;msg=m;flash=300;fc='bad';env.sfx('bad');if(miss<0){miss=0;draw();ui();return c.end('fail')}}
  function tap(){const i=at();if(i<0){msg='ตรงเส้นกลางยังเป็นคำพูด รอลมหายใจ';return ui()}const b=B[i];if(b.st==='ok'){msg='อันนี้จับไปแล้ว';return ui()}if(b.st==='bad')return;
    if(b.c){b.st='ok';msg='รูปเดียวกันทุกจุด';flash=260;fc='ok';env.sfx('click');if(nF()>=need){draw();ui();return c.end('win')}}else{b.st='bad';slip('อันนี้ปลายไม่เหมือนต้นแบบ คนหายใจจริง ๆ');if(c.over)return}
    if(CALM)go();draw();ui()}
  c.act=m=>{if(c.over)return;if(m==='calm'){calmFlip(el);if(CALM&&at()<0)t=(Math.max(0,Math.floor(t/step))+.5)*step;draw();return ui()}if(m==='hit')return tap();if(m==='no'&&CALM){go();if(laps>=LAPS)return c.end('fail');msg='';draw();ui()}};
  let k=0;c.loop(dt=>{flash=Math.max(0,flash-dt);if(!CALM){t+=dt;if(t>=lap+300){t=-500;laps++;if(laps>=LAPS){ui();return c.end('fail')}msg='เทปวนกลับมารอบใหม่'}}draw();if(++k%8===0&&!CALM)ui()});if(CALM)t=.5*step;draw();ui();
  c.state=()=>({type:'breath',seq:B.map(b=>b.c),n:nF(),need,miss,left:Math.round(t),calm:CALM,over:c.over});
  c.solve=stay=>{B.forEach((b,i)=>{if(!c.over&&b.c&&b.st!=='ok'){t=(i+.5)*step;tap()}});if(!stay)c.ok()};c.fail=stay=>{miss=0;if(!c.over)c.end('fail');if(!stay)c.ok()};return c}

// ---------- o) ถือสายไว้: กดค้างเพื่อพูด ปล่อยเพื่อฟัง ประคองเข็มในแถบที่เลื่อน จนคนข้างนอกไปถึง ----------
// cfg {sec, says:[ประโยคของปลายสาย], far, near} · แบบไม่จับเวลา: แตะ "พูด" หรือ "ฟัง" ทีละจังหวะ
// lab = ถ้อยคำบนปุ่มและคำเตือน (ดูค่าเริ่มต้นใน T_) · scene:'floor' ฉากล่างเป็นพื้นไม้หักกับแสงที่เดินเข้ามา
function hold(el,sp,env){const r=rng(sp.seed),L=sp.lvl,cf=sp.cfg||{},need=(cf.sec||30)*1000,W=320,H=200,says=cf.says&&cf.says.length?cf.says:['...'],HB=.17-.02*L,PAT=5200-500*L;
  const ph=[r()*6.28,r()*6.28,r()*6.28],f1=.00052+r()*.00016,f2=.00121+r()*.0003,bars=[...Array(40)].map(()=>.25+.75*r());
  const T_={start:'แตะค้างที่ปุ่มเพื่อเริ่มพูด',press:'กดค้างเพื่อพูด',on:'กำลังพูด ปล่อยเพื่อฟัง',beat:'พูดหนึ่งจังหวะ',rest:'เงียบ ฟังเธอหนึ่งจังหวะ',hi:'พูดมาก',lo:'เงียบ',hot:'พูดเร็วไป เธอเริ่มเงียบ ปล่อยแล้วฟัง',cold:'เงียบนานไป เธอถามว่ายังอยู่ไหม พูดอะไรสักอย่าง',far:cf.far||'คนข้างนอก',bar:'แถบบนคือความอดทนของปลายสาย',...cf.lab||{}},FLOOR=cf.scene==='floor'||cf.scene==='tarp';
  let t=0,y=.5,v=0,down=false,prog=0,pat=PAT,msg=T_.start,on=false,flick=0;const c=base(el,sp,env);
  const mid=q=>{const k=Math.min(1,q/6000);return .5+k*(.21*Math.sin(q*f1+ph[0])-.21*Math.sin(ph[0])*(1-k)+.09*Math.sin(q*f2+ph[1]))},M=()=>Math.max(HB+.04,Math.min(.96-HB,mid(t))),inB=()=>Math.abs(y-M())<=HB;
  shell(el,sp,`${calmBtn()}<div class="mgt"></div><canvas class="mgcv" aria-label="เข็มการสนทนา และระยะทางของคนที่กำลังไป"></canvas><p class="mgmsg" aria-live="polite" style="min-height:3em"></p><button class="act primary mgbig" data-m="say" style="touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none">${T_.press}</button><button class="act" data-m="hear">${T_.rest}</button>`);
  const cv=el.querySelector('.mgcv'),g=hidpi(cv,W,H),bt=el.querySelector('[data-m=say]'),X0=58,XW=W-X0-14,Y0=14,YH=128,yy=q=>Y0+(1-q)*YH;
  // ฉากพื้นไม้หัก: น้ำมืดใต้กระดาน แสงดวงเล็กเดินเข้ามาตามถนน
  // ฉากผ้าใบ: ผ้าใบพองตามแรงลม เสาเอียง สองคนดึงเชือก ฟ้าสว่างขึ้นเมื่อลมใกล้หมด
  function tarp(p){const ry=150,gst=(1-p)*(1+.5*Math.sin(t/310))*9,sag=Math.max(0,Math.min(1,1-pat/PAT))*9,Q=g.createLinearGradient(0,ry-6,0,H);Q.addColorStop(0,`rgb(${14+30*p},${20+30*p},${34+26*p})`);Q.addColorStop(1,'#0a0d14');g.fillStyle=Q;g.fillRect(0,ry-6,W,H-ry+6);
    if(p<.7&&Math.sin(t/900)>.985){g.fillStyle='rgba(210,225,255,.35)';g.fillRect(0,ry-6,W,H-ry+6)}
    g.strokeStyle='rgba(170,200,225,'+(.42*(1-p))+')';g.lineWidth=.9;g.beginPath();for(let i=0;i<34;i++){const x=(i*47+t*.22)%(W+30)-15,yy2=ry-4+(i*29+t*.31)%52;g.moveTo(x,yy2);g.lineTo(x-4*(1-p)-1,yy2+7)}g.stroke();
    const X0=46,X1=214,Y=ry+6+sag;g.strokeStyle='#8f98a2';g.lineWidth=2.4;g.beginPath();g.moveTo(X0,H);g.lineTo(X0-2,Y+4);g.moveTo(X1-6,H);g.lineTo(X1+gst*.4,Y+4);g.stroke();
    g.fillStyle='#b8483c';g.beginPath();g.moveTo(X0-14,Y+7);g.quadraticCurveTo((X0+X1)/2,Y-12-gst*1.5,X1+12,Y+5);g.quadraticCurveTo((X0+X1)/2,Y+3-gst*.6,X0-14,Y+7);g.fill();g.fillStyle='#e8d9b8';for(let i=0;i<4;i++){const a=X0+8+i*42;g.beginPath();g.moveTo(a,Y+3-gst*.4);g.quadraticCurveTo(a+9,Y-8-gst,a+18,Y+1-gst*.5);g.quadraticCurveTo(a+9,Y+1-gst*.7,a,Y+3-gst*.4);g.fill()}
    g.fillStyle='#3a2b20';g.fillRect(92,H-20,66,5);g.fillRect(96,H-15,4,15);g.fillRect(150,H-15,4,15);g.fillStyle='#c9b48a';g.fillRect(104,H-29,18,9);g.fillStyle='#7f9aa8';g.fillRect(128,H-27,15,7);
    const hx=272+(down?4:0);g.strokeStyle='#d9c79a';g.lineWidth=1.6;g.beginPath();g.moveTo(X1+12,Y+5);g.quadraticCurveTo(246,Y+(down?10:20),hx-9,H-24);g.stroke();
    [[hx,'#3c5a72'],[hx+20,'#4a4a52']].forEach(([x,cl],i)=>{const ln=down?5:1;g.fillStyle=cl;g.beginPath();g.moveTo(x-5+ln,H-32);g.lineTo(x+6+ln,H-32);g.lineTo(x+4,H-13);g.lineTo(x-5,H-13);g.fill();g.fillStyle='#23262c';g.fillRect(x-6,H-13,4,13);g.fillRect(x+2,H-13,4,13);g.fillStyle='#d9a77c';g.beginPath();g.arc(x+ln+1,H-37,5.4,0,7);g.fill();g.fillStyle='#1a1412';g.beginPath();g.arc(x+ln+1,H-38.5,5.8,Math.PI,0);g.fill();g.strokeStyle='#d9a77c';g.lineWidth=3;g.beginPath();g.moveTo(x+ln-2,H-28);g.lineTo(x-10,H-23);g.stroke();if(i){g.strokeStyle='#111';g.lineWidth=2;g.beginPath();g.arc(x+ln+1,H-31,4.5,.2,2.9);g.stroke()}})}
  // ฉากสัญญาณ: เสาโทรศัพท์เก้าต้นคือเก้าวินาที คลื่นเสียงวิ่งจากศูนย์มาหาโต๊ะของคุณ
  function signal(p){const ry=146;const Q=g.createLinearGradient(0,ry,0,H);Q.addColorStop(0,'#101a2a');Q.addColorStop(1,'#070a10');g.fillStyle=Q;g.fillRect(0,ry,W,H-ry);const wk=Math.max(0,Math.min(1,pat/PAT)),px=i=>26+i*(W-60)/8;
    g.fillStyle='#e9dca8';for(let i=0;i<14;i++){g.globalAlpha=.25+.3*Math.sin(t/500+i*2);g.fillRect((i*53+7)%W,ry+3+(i*17)%14,1.4,1.4)}g.globalAlpha=1;g.fillStyle='#0b1018';g.fillRect(0,H-7,W,7);
    for(let i=0;i<9;i++){const x=px(i),lit=p*9>=i+.5;g.fillStyle='#2b3340';g.fillRect(x-1.2,ry+12,2.4,H-ry-14);g.fillRect(x-7,ry+15,14,1.8);g.fillStyle=lit?'#7af0c0':'#33404e';g.beginPath();g.arc(x,ry+12,2.6,0,7);g.fill();if(lit){const q=g.createRadialGradient(x,ry+12,1,x,ry+12,12);q.addColorStop(0,'rgba(122,240,192,.35)');q.addColorStop(1,'rgba(122,240,192,0)');g.fillStyle=q;g.fillRect(x-12,ry,24,24)}}
    g.strokeStyle=wk<.4?'#c96a5a':'#6c7c8c';g.lineWidth=1.3;g.beginPath();for(let x=4;x<=W-22;x+=2){const u=(x-26)/((W-60)/8),sag=4*Math.sin(Math.PI*(u-Math.floor(u))),pos=26+(W-60)*p,env2=x<pos?Math.exp(-Math.pow((pos-x)/70,2)):0,a=env2*5*Math.sin(x*.55-t/45)*(.3+.7*wk);g[x===4?'moveTo':'lineTo'](x,ry+16+sag+a)}g.stroke();
    g.fillStyle='#d9a14a';g.fillRect(W-24,H-22,18,9);g.fillStyle='#8a5a2a';g.fillRect(W-27,H-25,24,4);g.fillStyle=p>=1?'#fff2c0':'#3a2c1a';g.beginPath();g.arc(W-15,H-17,2.6,0,7);g.fill()}
  function floor(p){const ry=150;g.fillStyle='#060a0f';g.fillRect(0,ry-6,W,H-ry+6);for(let i=0;i<9;i++){g.fillStyle='rgba(120,160,175,'+(.10+.08*Math.sin(t/420+i*1.7))+')';g.fillRect((i*41+t*.012)%W,ry+30+(i%4)*5,26,1.4)}
    const lx=16+(W-126)*p,ly=ry+10+Math.sin(t/260)*1.6,R=26+34*p,q=g.createRadialGradient(lx,ly,1,lx,ly,R);q.addColorStop(0,'rgba(255,226,150,.95)');q.addColorStop(.2,'rgba(255,180,80,.45)');q.addColorStop(1,'rgba(255,150,50,0)');g.fillStyle=q;g.fillRect(lx-R,ly-R,R*2,R*2);g.fillStyle='rgba(255,200,110,.30)';for(let i=0;i<4;i++)g.fillRect(lx-7+i*2,ry+28+i*4,14-i*3,1.6);
    const sg=Math.max(0,Math.min(1,1-pat/PAT))*6;g.fillStyle='#4a3220';for(let i=0;i<4;i++)g.fillRect(W-92+i*23,ry+18+(i===1||i===2?sg:0),21,6);g.fillStyle='#2a1a10';for(let i=0;i<4;i++)g.fillRect(W-92+i*23,ry+24+(i===1||i===2?sg:0),21,3);
    const X=W-46,Y=ry+16+sg;g.fillStyle='#2c3a4a';g.fillRect(X-9,Y-22,18,20);g.fillStyle='#d9a77c';g.beginPath();g.arc(X,Y-28,7,0,7);g.fill();g.fillStyle='#1a1412';g.beginPath();g.arc(X,Y-30,7.4,Math.PI,0);g.fill();g.fillStyle='#2c3a4a';g.fillRect(X-28,Y-16,20,5);g.fillRect(X+8,Y-16,20,5);g.fillStyle='#d9a77c';g.fillRect(X-31,Y-17,5,6);g.fillRect(X+26,Y-17,5,6)}
  function draw(){const G=g.createLinearGradient(0,0,0,H);G.addColorStop(0,'#0d1b23');G.addColorStop(1,'#060c11');g.fillStyle=G;g.fillRect(0,0,W,H);
    // เส้นทางของแถบข้างหน้า: เห็นล่วงหน้าราวสามวินาที
    g.beginPath();for(let i=0;i<=30;i++){const q=t+i*110,m=Math.max(HB+.04,Math.min(.96-HB,mid(q))),x=X0+XW*(.28+.72*i/30);g[i?'lineTo':'moveTo'](x,yy(m+HB))}for(let i=30;i>=0;i--){const q=t+i*110,m=Math.max(HB+.04,Math.min(.96-HB,mid(q)));g.lineTo(X0+XW*(.28+.72*i/30),yy(m-HB))}g.closePath();g.fillStyle='rgba(122,240,192,.13)';g.fill();
    const ok=inB(),m=M(),xn=X0+XW*.28;g.fillStyle=ok?'rgba(122,240,192,.55)':'rgba(255,170,90,.45)';g.fillRect(X0,yy(m+HB),XW*.28,HB*2*YH);
    for(let i=0;i<22;i++){const x=X0+i*3.8,a=(down?1:.18)*bars[(i+Math.floor(t/70))%40]*13;g.fillStyle=down?'#ffd58a':'#4d7a80';g.fillRect(x,yy(y)-a/2,2,a)}
    g.fillStyle='#fff';g.fillRect(X0,yy(y)-1,XW*.28,2);g.beginPath();g.arc(xn,yy(y),6,0,7);g.fillStyle=ok?'#7af0c0':'#ff8a5a';g.fill();
    g.font=font(12);g.textAlign='left';g.fillStyle='#a9c4c6';g.fillText(T_.hi,8,Y0+10);g.fillText(T_.lo,8,Y0+YH);
    // ถนน: รถขยับตามเวลาที่ถือสายไว้ได้
    const ry=176,p=Math.min(1,prog/need),cx=20+(W-70)*p;if(cf.scene==='signal')signal(p);else if(cf.scene==='tarp')tarp(p);else if(FLOOR)floor(p);else{g.fillStyle='#12242c';g.fillRect(0,ry-4,W,24);g.fillStyle='#38525a';for(let x=6;x<W-30;x+=16)g.fillRect(x,ry+7,8,2);
    const lg=g.createLinearGradient(cx+12,0,cx+66,0);lg.addColorStop(0,'rgba(255,232,170,.5)');lg.addColorStop(1,'rgba(255,232,170,0)');g.fillStyle=lg;g.beginPath();g.moveTo(cx+12,ry+4);g.lineTo(cx+66,ry-6);g.lineTo(cx+66,ry+16);g.closePath();g.fill();
    g.fillStyle='#c9d4d8';g.fillRect(cx-12,ry+1,25,8);g.fillStyle='#7f969e';g.fillRect(cx-6,ry-4,13,6);g.fillStyle='#0a1216';g.fillRect(cx-8,ry+8,5,4);g.fillRect(cx+5,ry+8,5,4);
    g.fillStyle='#5a3f22';g.fillRect(W-28,ry-14,20,22);g.fillStyle='#8a4a34';g.beginPath();g.moveTo(W-32,ry-13);g.lineTo(W-18,ry-24);g.lineTo(W-4,ry-13);g.fill();g.fillStyle='#ffcf7a';g.fillRect(W-22,ry-8,7,8)}
    if(flick>0){g.fillStyle=`rgba(255,90,74,${flick/1500})`;g.fillRect(0,0,W,H)}}
  function ui(){const p=Math.round(prog/need*100);el.querySelector('.mgt').innerHTML=timerBar(pat,PAT,T_.far+' มาแล้ว '+p+'% ของทาง · '+T_.bar);const q0=says[Math.floor(prog/need*says.length*1.001)%says.length],s=on?(FLOOR?q0:'“'+q0+'”'):'';el.querySelector('.mgmsg').textContent=msg||s;el.querySelector('[data-m=hear]').style.display=CALM?'':'none';bt.textContent=CALM?T_.beat:down?T_.on:T_.press}
  function tick(dt){const T=dt/1000;t+=dt;v+=((down?1.5:-1.15)-v*1.6)*T;y+=v*T;if(y<0){y=0;v=0}if(y>1){y=1;v=0}
    if(inB()){prog+=dt;pat=Math.min(PAT,pat+dt*.35);msg=''}else{pat-=dt;if(pat<PAT*.55)msg=y>M()?T_.hot:T_.cold}
    if(prog>=need){draw();ui();return c.end('win')}if(pat<=0){pat=0;env.sfx('bad');draw();ui();return c.end('fail')}}
  function beat(s){down=s;on=true;for(let i=0;i<7&&!c.over;i++)tick(50);down=false;if(c.over)return;
    // จังหวะละครึ่งวินาที แบบไม่จับเวลาเดินทางได้เร็วกว่าสองเท่า จะได้ไม่ต้องแตะเกินสี่สิบครั้ง
    if(inB())prog=Math.min(need,prog+350);v*=.35;if(prog>=need){draw();ui();return c.end('win')}draw();ui()}
  c.act=m=>{if(c.over)return;if(m==='calm'){calmFlip(el);down=false;v=0;msg=CALM?'แตะทีละจังหวะ ดูว่าแถบกำลังไปทางไหน':T_.start;if(!CALM)on=false;draw();return ui()}if(CALM&&m==='say')beat(true);else if(CALM&&m==='hear')beat(false)};
  const press=e=>{if(CALM||c.over)return;if(e.cancelable)e.preventDefault();down=true;if(!on){on=true;env.sfx('click')}try{bt.setPointerCapture(e.pointerId)}catch(_){}ui()},rel=()=>{if(CALM||!down)return;down=false;if(!c.over)ui()};
  bt.addEventListener('pointerdown',press);['pointerup','pointercancel','lostpointercapture'].forEach(k=>bt.addEventListener(k,rel));bt.addEventListener('contextmenu',e=>e.preventDefault());
  bt.addEventListener('keydown',e=>{if(!CALM&&(e.key===' '||e.key==='Enter')){e.preventDefault();if(!e.repeat){down=true;on=true;ui()}}});bt.addEventListener('keyup',e=>{if(!CALM&&(e.key===' '||e.key==='Enter')){e.preventDefault();rel()}});
  let k=0;c.loop(dt=>{if(!CALM&&on)tick(dt);if(c.over)return;draw();if(++k%8===0)ui()});draw();ui();
  c.state=()=>({type:'hold',hb:+HB.toFixed(3),sd:+ph[0].toFixed(3),n:Math.round(prog/need*100),left:Math.round(pat),pos:+y.toFixed(3),mode:+M().toFixed(3),best:M()>y,hot:on,calm:CALM,over:c.over});
  c.solve=stay=>{if(!c.over){prog=need;draw();ui();c.end('win')}if(!stay)c.ok()};c.fail=stay=>{if(!c.over)c.end('fail');if(!stay)c.ok()};return c}

// ---------- ถ) จับเงา: ลากดวงไฟให้เงาบนผนังทับเส้นประ แล้วค้างไว้ ----------
// เงาฉายจริงจากจุดกำเนิดแสง: จุดบนเงา = ไฟ + (จุดบนของ - ไฟ) * z  (z = ระยะไฟถึงผนังหารระยะไฟถึงของ)
// cfg {set:'room'|'pots', n:จำนวนเงา, time วินาที, words:[ข้อความตอนล็อกแต่ละเงา]} · แบบไม่จับเวลา: ปุ่มลูกศรทีละนิด นับจำนวนครั้ง
const SHOBJ={
 rack:{x:176,y:96,z:1.62,p:[[[-3,-44],[3,-44],[3,42],[12,48],[-12,48],[-3,42]],[[-24,-38],[24,-38],[24,-33],[-24,-33]],[[8,-34],[22,-34],[26,-2],[18,4],[6,-2]]]},
 desk:{x:150,y:132,z:1.45,p:[[[-40,-10],[40,-10],[40,-4],[-40,-4]],[[-36,-4],[-31,-4],[-31,30],[-36,30]],[[31,-4],[36,-4],[36,30],[31,30]],[[-10,-26],[14,-26],[16,-10],[-12,-10]]]},
 chair:{x:206,y:120,z:1.78,p:[[[-14,-32],[-9,-32],[-9,26],[-14,26]],[[-14,2],[16,2],[16,7],[-14,7]],[[11,7],[16,7],[16,26],[11,26]],[[-14,-30],[-11,-30],[-11,0],[-14,0]],[[-9,-28],[2,-26],[2,-20],[-9,-22]]]},
 pot:{x:160,y:112,z:1.6,p:[[[-24,-14],[24,-14],[21,18],[14,24],[-14,24],[-21,18]],[[-28,-20],[28,-20],[28,-14],[-28,-14]],[[-5,-28],[5,-28],[5,-20],[-5,-20]],[[-36,-10],[-24,-10],[-24,-4],[-36,-4]],[[24,-10],[36,-10],[36,-4],[24,-4]]]},
 rail:{x:170,y:118,z:1.42,p:[[[-48,-22],[48,10],[48,17],[-48,-15]],[[-40,-16],[-35,-14],[-35,34],[-40,34]],[[-12,-6],[-7,-4],[-7,34],[-12,34]],[[16,4],[21,6],[21,34],[16,34]],[[40,12],[46,14],[46,34],[40,34]]]},
 school:{x:182,y:116,z:1.72,p:[[[-26,-12],[26,-12],[26,-6],[-26,-6]],[[-23,-6],[-19,-6],[-19,28],[-23,28]],[[19,-6],[23,-6],[23,28],[19,28]],[[-6,-34],[-2,-34],[-2,-12],[-6,-12]],[[-20,-34],[12,-34],[12,-29],[-20,-29]]]},
 // ของในบ้านเลขที่เจ็ด (s42): ตู้กับข้าว เปล บันได
 cupb:{x:172,y:112,z:1.6,p:[[[-24,-36],[24,-36],[24,-31],[-24,-31]],[[-22,-31],[22,-31],[22,-6],[-22,-6]],[[-22,-3],[22,-3],[22,18],[-22,18]],[[-22,18],[-17,18],[-17,32],[-22,32]],[[17,18],[22,18],[22,32],[17,32]]]},
 crib:{x:152,y:118,z:1.56,p:[[[-34,-8],[34,-8],[28,12],[-28,12]],[[-38,-14],[-32,-14],[-30,26],[-36,26]],[[32,-14],[38,-14],[36,26],[30,26]],[[-20,-32],[20,-32],[20,-28],[-20,-28]],[[-19,-28],[-16,-28],[-28,-8],[-31,-8]],[[16,-28],[19,-28],[31,-8],[28,-8]]]},
 ladd:{x:188,y:114,z:1.6,p:[[[-22,-40],[-17,-40],[-9,34],[-14,34]],[[8,-40],[13,-40],[21,34],[16,34]],[[-20,-28],[10,-28],[10,-24],[-20,-24]],[[-18,-12],[13,-12],[13,-8],[-18,-8]],[[-15,4],[15,4],[15,8],[-15,8]],[[-13,20],[18,20],[18,24],[-13,24]]]}
};
function shade(el,sp,env){const L=sp.lvl,cf=sp.cfg||{},W=320,H=224,N=cf.n||3,R=rng(sp.seed),HOLD=800,TOL=7.5-1.2*L,total=((cf.time||42)-4*L)*1000,steps=N*13+8-4*L;
  const ids=(cf.set==='pots'?['pot','rail','school']:cf.set==='house'?['cupb','crib','ladd']:['rack','desk','chair']).slice(0,N),HY=116+R()*14,TG=ids.map((k,i)=>[[74,250,120,214][i%4]+(R()-.5)*30,HY+(R()-.5)*4]);
  let n=0,lp=[160,176],held=0,left=total,used=0,t=0,msg='',drag=null,lock=0;const c=base(el,sp,env);
  const A=[['l','ซ้าย'],['r','ขวา'],['u','ขึ้น'],['d','ลง']];
  shell(el,sp,`${calmBtn()}<div class="mgt"></div><canvas class="mgcv" aria-label="ผนังกับเงาของที่ถูกไฟส่อง" style="touch-action:none;cursor:grab"></canvas><div class="mgsh" style="display:none;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:8px">${A.map(a=>`<button class="act" data-m="${a[0]}" style="min-height:44px;margin:0;text-align:center">${a[1]}</button>`).join('')}</div><p class="mgmsg" aria-live="polite" style="min-height:3em"></p>`);
  const cv=el.querySelector('.mgcv'),g=hidpi(cv,W,H),bg=document.createElement('canvas');bg.width=W*2;bg.height=H*2;const w=bg.getContext('2d');w.scale(2,2);
  (()=>{let a=11;const rr=()=>(a=(a*16807)%2147483647)/2147483647,room=cf.set!=='pots';
    if(room){for(let i=0;i<11;i++){const v=rr();w.fillStyle=`hsl(${27+v*5},${28+v*10}%,${50+v*7}%)`;w.fillRect(i*30,0,30,H);w.fillStyle='rgba(30,16,6,.4)';w.fillRect(i*30+28.6,0,1.4,H);w.strokeStyle='rgba(50,28,10,.10)';for(let k=0;k<5;k++){const x=i*30+3+k*5;w.beginPath();w.moveTo(x,0);w.bezierCurveTo(x+rr()*5-2,H*.3,x+rr()*5-2,H*.7,x,H);w.stroke()}}
      for(let i=0;i<26;i++){w.fillStyle='rgba(60,46,30,'+(.03+rr()*.05)+')';w.beginPath();w.ellipse(rr()*W,H*(.5+rr()*.5),14+rr()*34,6+rr()*14,0,0,7);w.fill()}}
    else{w.fillStyle='#c9b99a';w.fillRect(0,0,W,H);for(let i=0;i<240;i++){w.fillStyle=rr()>.5?'rgba(255,244,220,.10)':'rgba(90,66,40,.08)';w.beginPath();w.ellipse(rr()*W,rr()*H,4+rr()*20,2+rr()*8,rr()*3,0,7);w.fill()}w.strokeStyle='rgba(70,48,28,.35)';w.lineWidth=.8;for(let k=0;k<4;k++){let x=rr()*W,y=0;w.beginPath();w.moveTo(x,y);while(y<H*.6){x+=rr()*14-7;y+=8+rr()*10;w.lineTo(x,y)}w.stroke()}}
    w.fillStyle='#3a2616';w.fillRect(0,H-22,W,22);w.fillStyle='#5a3c22';w.fillRect(0,H-22,W,3)})();
  const proj=(o,l)=>o.p.map(q=>q.map(([x,y])=>[l[0]+(o.x+x-l[0])*o.z,l[1]+(o.y+y-l[1])*o.z])),path=(q)=>{g.moveTo(q[0][0],q[0][1]);for(let i=1;i<q.length;i++)g.lineTo(q[i][0],q[i][1]);g.closePath()};
  // ความต่างของเงา = ระยะไฟจากจุดที่ถูก คูณอัตราเลื่อนของเงา
  const O=()=>SHOBJ[ids[Math.min(n,N-1)]],off=()=>Math.hypot(lp[0]-TG[Math.min(n,N-1)][0],lp[1]-TG[Math.min(n,N-1)][1]),ok=()=>off()<=TOL;
  function draw(){const o=O(),fl=1+.03*Math.sin(t/70)+.02*Math.sin(t/31),x=lp[0],y=lp[1],hit=ok()||lock>0;g.drawImage(bg,0,0,W,H);
    const S=proj(o,lp);g.save();g.filter='blur(1.3px)';g.fillStyle='rgba(22,12,8,.74)';g.beginPath();S.forEach(path);g.fill();g.restore();
    const G=g.createRadialGradient(x,y,6,x,y,250*fl);G.addColorStop(0,'rgba(255,226,150,.34)');G.addColorStop(.28,'rgba(120,70,20,.10)');G.addColorStop(.62,'rgba(10,6,8,.62)');G.addColorStop(1,'rgba(5,4,8,.90)');g.fillStyle=G;g.fillRect(0,0,W,H);
    const D=proj(o,TG[Math.min(n,N-1)]);g.save();g.setLineDash([5,4]);g.lineWidth=2;g.strokeStyle='rgba(0,0,0,.55)';g.beginPath();D.forEach(path);g.stroke();g.strokeStyle=hit?'#8ff0bc':'#ffe7b0';g.lineWidth=1.4;g.lineDashOffset=0;g.beginPath();D.forEach(path);g.stroke();g.restore();
    // ตัวของจริงที่ขวางแสง
    g.save();g.translate(o.x,o.y);g.fillStyle='#1c120c';g.beginPath();o.p.forEach(q=>path(q));g.fill();g.strokeStyle='rgba(255,196,110,.65)';g.lineWidth=1.1;g.beginPath();o.p.forEach(q=>path(q));g.stroke();g.restore();
    // ดวงไฟ
    const q=g.createRadialGradient(x,y,1,x,y,30*fl);q.addColorStop(0,'rgba(255,250,226,1)');q.addColorStop(.22,'rgba(255,214,120,.85)');q.addColorStop(1,'rgba(255,150,40,0)');g.fillStyle=q;g.fillRect(x-32,y-32,64,64);g.strokeStyle='#241a10';g.lineWidth=2;g.beginPath();g.arc(x,y,9,0,7);g.stroke();
    if(!CALM&&held>40){g.strokeStyle='#8ff0bc';g.lineWidth=4;g.beginPath();g.arc(x,y,17,-1.57,-1.57+6.28*Math.min(1,held/HOLD));g.stroke()}
    if(!used&&!CALM&&t%1600<1000){g.strokeStyle='rgba(255,230,170,.9)';g.setLineDash([5,4]);g.lineWidth=2;g.beginPath();g.arc(x,y,20,0,7);g.stroke();g.setLineDash([])}
    for(let i=0;i<N;i++){g.fillStyle=i<n?'#8ff0bc':'rgba(255,255,255,.28)';g.beginPath();g.arc(12+i*13,12,4,0,7);g.fill()}
    if(!CALM&&left/total<.3){g.fillStyle=`rgba(40,6,8,${(.3-left/total)*1.3})`;g.fillRect(0,0,W,H)}}
  const say=()=>msg||(off()>70?'เงายังห่างจากเส้นประ ลากไฟไปทางตรงข้ามกับที่อยากให้เงาไป':off()>24?'ใกล้แล้ว เงาเลื่อนสวนทางกับไฟเสมอ':ok()?'ตรงแล้ว ค้างไว้':'เกือบทับพอดี ขยับทีละนิด');
  function ui(){const s=Math.max(0,Math.ceil(left/1000/TS()));el.querySelector('.mgt').innerHTML=timerBar(left,total,'เงาที่ '+Math.min(n+1,N)+' จาก '+N+(CALM?' · ขยับได้อีก '+Math.max(0,Math.ceil(left/total*steps))+' ครั้ง':' · เหลือ '+s+' วินาที'));el.querySelector('.mgmsg').textContent=say();el.querySelector('.mgsh').style.display=CALM?'grid':'none'}
  function hit(){msg=(cf.words&&cf.words[n])||'เงาทับพอดี';n++;held=0;env.sfx('click');if(n>=N){draw();ui();return c.end('win')}lock=900;setTimeout(()=>{if(!c.over){msg='';ui()}},1300)}
  const lose=()=>{if(left>0)return false;left=0;draw();ui();c.end('fail');return true};
  const mv=(x,y)=>{lp=[Math.max(8,Math.min(W-8,x)),Math.max(14,Math.min(H-28,y))]};
  c.act=m=>{if(c.over)return;if(m==='calm'){calmFlip(el);held=0;msg=CALM?'แตะปุ่มเพื่อขยับไฟทีละนิด หยุดตรงเมื่อเงาทับเส้นประ':'';if(CALM)mv(Math.round(lp[0]),Math.round(lp[1]));draw();return ui()}
    if(!CALM||!'lrud'.includes(m))return;used=1;msg='';const T=TG[n],ax=m==='l'||m==='r'?0:1,sg=m==='l'||m==='u'?-1:1,gap=(T[ax]-lp[ax])*sg,st=gap>0&&gap<26?Math.max(4,gap):26;const q=lp.slice();q[ax]+=sg*st;mv(q[0],q[1]);left-=total/steps;env.sfx('click');if(ok())return hit(),c.over||(draw(),ui());if(lose())return;draw();ui()};
  const pt=e=>{const b=cv.getBoundingClientRect();return[(e.clientX-b.left)/b.width*W,(e.clientY-b.top)/b.height*H]};
  // ลากแบบสัมพัทธ์: นิ้วอยู่ตรงไหนก็ได้ ไฟขยับตาม จะได้ไม่ถูกนิ้วบัง
  cv.addEventListener('pointerdown',e=>{if(CALM||c.over)return;if(e.cancelable)e.preventDefault();used=1;const p=pt(e);drag=[p[0]-lp[0],p[1]-lp[1]];try{cv.setPointerCapture(e.pointerId)}catch(_){}});
  cv.addEventListener('pointermove',e=>{if(!drag||CALM||c.over)return;const p=pt(e);mv(p[0]-drag[0],p[1]-drag[1])});['pointerup','pointercancel','lostpointercapture'].forEach(k=>cv.addEventListener(k,()=>{drag=null}));
  let k=0;c.loop(dt=>{t+=dt;lock=Math.max(0,lock-dt);if(!CALM){left-=dt;if(lose())return;if(!lock&&ok()&&used){held+=dt;if(held>=HOLD)hit()}else held=Math.max(0,held-dt*2)}if(c.over)return;draw();if(++k%8===0)ui()});draw();ui();
  c.state=()=>({type:'shade',n,of:N,pos:[lp[0]/W,lp[1]/H],target:n<N?[TG[n][0]/W,TG[n][1]/H]:null,ok:ok(),held,left,calm:CALM,over:c.over});
  c.solve=stay=>{while(!c.over){lp=TG[n].slice();hit()}if(!stay)c.ok()};c.fail=stay=>{if(!c.over)c.end('fail');if(!stay)c.ok()};return c}

// ---------- p) ล้างโคลน: ลากฉีดน้ำให้เห็นของข้างใต้ก่อนน้ำในถังหมด จุดเปราะแช่นานจะแตก ----------
// cfg {obj:'watch|seat|belt|bag|book|pole', tank วินาที, need สัดส่วนที่ต้องสะอาด, fragile จำนวนจุดเปราะ} · แบบไม่จับเวลา: แตะทีละช่อง
const DOBJ={
 // ขอบเปลใต้ถุนบ้านเลขที่เจ็ด (s42)
 cradle:{hit:(x,y)=>{const m=112+Math.pow((x-160)/120,2)*34;return x>34&&x<286&&y>m-38&&y<m+36},fr:[[70,128],[128,104],[204,104],[256,128]],draw(g){
  let q=g.createLinearGradient(0,0,0,224);q.addColorStop(0,'#3a2c1e');q.addColorStop(1,'#1c130b');g.fillStyle=q;g.fillRect(0,0,320,224);for(let i=0;i<110;i++){g.fillStyle=`rgba(${110+(i*7)%50},${80+(i*5)%34},46,.16)`;g.beginPath();g.ellipse((i*67)%330,(i*43)%224,3+(i%6)*3,2+(i%3),i,0,7);g.fill()}
  const top=x=>78+Math.pow((x-160)/120,2)*34,arc=(d,rv)=>{for(let i=0;i<=24;i++){const x=rv?284-i*10.2:36+i*10.2;g.lineTo(x,top(x)+d)}};g.fillStyle='rgba(0,0,0,.5)';g.beginPath();arc(8);arc(76,1);g.fill();q=g.createLinearGradient(0,70,0,170);q.addColorStop(0,'#b07c4a');q.addColorStop(.5,'#8a5a32');q.addColorStop(1,'#5a3820');g.fillStyle=q;g.beginPath();arc(0);arc(66,1);g.closePath();g.fill();g.strokeStyle='#3a2210';g.lineWidth=2;g.stroke();
  g.strokeStyle='rgba(50,28,12,.35)';g.lineWidth=1;for(let k=1;k<7;k++){g.beginPath();for(let i=0;i<=24;i++){const x=38+i*10,y=top(x)+k*9.4+Math.sin(i*.7+k)*1.4;i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}
  g.textAlign='center';g.font=font(25,'bold');for(const[s,x,y]of[['ยืนยง',160,106],['อยู่',182,137]]){g.fillStyle='rgba(30,14,4,.85)';g.fillText(s,x+1.4,y+1.4);g.fillStyle='#c0392b';g.fillText(s,x,y)}g.textAlign='left';
  // ครึ่งหน้าของแถวล่างปลวกกินไปหมด
  g.fillStyle='#22160c';g.beginPath();g.ellipse(134,132,27,14,-.1,0,7);g.fill();for(let i=0;i<34;i++){g.fillStyle=i%3?'#2a1a0e':'#c8a070';g.beginPath();g.arc(108+(i*17)%54,118+(i*11)%28,1.4+(i%3),0,7);g.fill()}
  g.fillStyle='#8a8478';for(const x of[52,268]){g.beginPath();g.arc(x,top(x)+30,5,0,7);g.fill();g.fillStyle='#4a4640';g.beginPath();g.arc(x,top(x)+30,2,0,7);g.fill();g.fillStyle='#8a8478'}}},
 // เครื่องช่วยฟังข้างซ้ายในร่องกากน้ำตาล (s38)
 ear:{hit:(x,y)=>Math.hypot((x-150)/1.1,y-92)<58||Math.hypot(x-214,y-156)<38||(x>140&&x<220&&y>110&&y<160),fr:[[150,92],[112,74],[214,156],[186,132]],draw(g){
  let q=g.createLinearGradient(0,0,0,224);q.addColorStop(0,'#8a9094');q.addColorStop(.16,'#5c6266');q.addColorStop(.17,'#2a1c12');q.addColorStop(1,'#120a06');g.fillStyle=q;g.fillRect(0,0,320,224);g.fillStyle='#a8aeb2';g.fillRect(0,30,320,4);for(let i=0;i<11;i++){g.fillStyle='rgba(20,24,28,.6)';g.beginPath();g.arc(16+i*30,15,3.4,0,7);g.fill()}for(let i=0;i<70;i++){g.fillStyle=`rgba(${120+(i*7)%60},${70+(i*5)%30},30,.16)`;g.beginPath();g.ellipse((i*73)%320,50+(i*41)%170,10+(i%5)*4,2,0,0,7);g.fill()}
  g.save();g.translate(150,92);g.rotate(-.34);g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.ellipse(6,10,54,38,0,0,7);g.fill();q=g.createLinearGradient(-50,-40,44,40);q.addColorStop(0,'#f8dcc0');q.addColorStop(.55,'#d8a884');q.addColorStop(1,'#9a6a4c');g.fillStyle=q;g.beginPath();g.moveTo(-50,8);g.bezierCurveTo(-54,-44,20,-52,48,-18);g.bezierCurveTo(58,0,44,26,20,22);g.bezierCurveTo(-4,18,-8,40,-30,36);g.bezierCurveTo(-46,32,-50,22,-50,8);g.fill();g.strokeStyle='#7a5038';g.lineWidth=1.4;g.stroke();g.fillStyle='rgba(255,255,255,.4)';g.beginPath();g.ellipse(-14,-26,26,6,-.12,0,7);g.fill();
  g.fillStyle='#6a4632';for(let i=0;i<3;i++)for(let k=0;k<2;k++){g.beginPath();g.arc(-28+i*9,-6+k*9,2,0,7);g.fill()}g.fillStyle='#8a5c42';g.fillRect(12,-14,20,12);g.strokeStyle='#5a3826';g.strokeRect(12,-14,20,12);g.fillStyle='#b03a2c';g.beginPath();g.arc(-4,22,4.5,0,7);g.fill();g.restore();
  g.strokeStyle='rgba(236,226,208,.92)';g.lineWidth=8;g.lineCap='round';g.beginPath();g.moveTo(190,82);g.bezierCurveTo(236,84,186,132,208,146);g.stroke();g.strokeStyle='rgba(150,130,110,.6)';g.lineWidth=2;g.stroke();q=g.createRadialGradient(208,148,3,214,156,30);q.addColorStop(0,'#fff6e6');q.addColorStop(1,'#b8a48c');g.fillStyle=q;g.beginPath();g.ellipse(214,156,27,23,.4,0,7);g.fill();g.strokeStyle='#8a7660';g.lineWidth=1.2;for(const r of[17,10]){g.beginPath();g.ellipse(214,156,r*1.15,r,.4,0,7);g.stroke()}g.fillStyle='#4a3a2c';g.beginPath();g.arc(214,156,4,0,7);g.fill();g.lineCap='butt'}},
 stove:{hit:(x,y)=>Math.hypot((x-160)/1.25,y-112)<82,fr:[[160,112],[96,84],[226,88],[118,162],[206,164]],draw(g){
  g.fillStyle='#4a3a2a';g.fillRect(0,0,320,224);for(let i=0;i<120;i++){g.fillStyle=`rgba(${20+(i*7)%40},${14+(i*5)%26},8,.35)`;g.beginPath();g.ellipse((i*73)%320,(i*41)%224,5+(i%5)*2,2+(i%3),i,0,7);g.fill()}
  const q=g.createRadialGradient(130,76,10,160,112,120);q.addColorStop(0,'#e0905a');q.addColorStop(.6,'#a85c34');q.addColorStop(1,'#5a2e1a');g.fillStyle=q;g.beginPath();g.ellipse(160,112,118,92,0,0,7);g.fill();g.strokeStyle='#3a1c0e';g.lineWidth=3;g.beginPath();g.ellipse(160,112,86,66,0,0,7);g.stroke();
  const c=g.createRadialGradient(150,96,6,160,112,84);c.addColorStop(0,'#cdb48e');c.addColorStop(1,'#8f7450');g.fillStyle=c;g.beginPath();g.ellipse(160,112,83,63,0,0,7);g.fill();g.strokeStyle='rgba(70,48,28,.5)';g.lineWidth=1.2;for(let i=0;i<7;i++){g.beginPath();g.moveTo(160,112);let x=160,y=112;const a=i*.9;for(let k=0;k<4;k++){x+=Math.cos(a+k*.3)*18;y+=Math.sin(a+k*.3)*13;g.lineTo(x,y)}g.stroke()}
  for(let i=0;i<22;i++){const a=i*Math.PI/11,x=160+Math.cos(a)*84,y=112+Math.sin(a)*64;g.save();g.translate(x,y);g.rotate(a);g.fillStyle='rgba(70,44,24,.75)';g.beginPath();g.ellipse(0,0,8,6.4,0,0,7);g.fill();g.strokeStyle='rgba(240,214,170,.75)';g.lineWidth=1;for(let k=1;k<4;k++){g.beginPath();g.ellipse(1,0,k*2,k*1.5,0,-1.4,1.4);g.stroke()}g.restore()}}},
 // ทุกแบบ: draw(g) วาดของเต็มผืน 320x224 · hit(x,y) ส่วนที่ต้องล้างให้เห็น · fr จุดเปราะที่เลือกได้
 watch:{hit:(x,y)=>Math.hypot(x-160,y-112)<70||(Math.abs(y-112)<24&&x>22&&x<298),fr:[[160,112],[160,58],[214,112],[92,112],[244,118]],draw(g){
  const st=g.createLinearGradient(0,86,0,138);st.addColorStop(0,'#6a4a30');st.addColorStop(.5,'#4a3020');st.addColorStop(1,'#2a1a10');g.fillStyle=st;g.fillRect(14,90,292,44);g.strokeStyle='#8a6a44';g.setLineDash([5,4]);g.strokeRect(18.5,94.5,283,35);g.setLineDash([]);for(let i=0;i<5;i++){g.fillStyle='#140c08';g.beginPath();g.ellipse(36+i*15,112,3.4,4.4,0,0,7);g.fill()}
  let q=g.createRadialGradient(140,90,10,160,112,66);q.addColorStop(0,'#f2ead2');q.addColorStop(.6,'#b8a888');q.addColorStop(1,'#5a4c3a');g.fillStyle=q;g.beginPath();g.arc(160,112,64,0,7);g.fill();g.fillStyle='#8a7a5c';g.fillRect(222,105,10,14);
  q=g.createRadialGradient(146,94,6,160,112,54);q.addColorStop(0,'#fbf4dd');q.addColorStop(1,'#d8c8a0');g.fillStyle=q;g.beginPath();g.arc(160,112,53,0,7);g.fill();
  for(let i=0;i<60;i++){const a=i*Math.PI/30,b=i%5?48:43;g.strokeStyle=i%5?'#8a7a5c':'#2a2018';g.lineWidth=i%5?1:3;g.beginPath();g.moveTo(160+Math.cos(a)*b,112+Math.sin(a)*b);g.lineTo(160+Math.cos(a)*51,112+Math.sin(a)*51);g.stroke()}
  const h=(a,l,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(160-Math.sin(a)*8,112+Math.cos(a)*8);g.lineTo(160+Math.sin(a)*l,112-Math.cos(a)*l);g.stroke();g.lineCap='butt'};
  h((6+12/60)*Math.PI/6,27,5,'#1a1410');h(12*Math.PI/30,41,3.4,'#1a1410');h(38*Math.PI/30,44,1.2,'#a83a2c');g.fillStyle='#1a1410';g.beginPath();g.arc(160,112,4,0,7);g.fill();
  g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=1;g.beginPath();g.moveTo(128,80);g.lineTo(150,104);g.lineTo(146,126);g.moveTo(150,104);g.lineTo(188,92);g.stroke();g.fillStyle='rgba(255,255,255,.16)';g.beginPath();g.ellipse(142,88,30,14,-.7,0,7);g.fill()}},
 seat:{hit:(x,y)=>y>70&&y<176&&x>24&&x<296,fr:[[92,120],[176,120],[244,104],[132,150]],draw(g){
  g.fillStyle='#2a2622';g.fillRect(0,0,320,224);let q=g.createLinearGradient(0,0,0,74);q.addColorStop(0,'#6a4a3a');q.addColorStop(1,'#3a261c');g.fillStyle=q;g.beginPath();g.moveTo(0,0);g.lineTo(196,0);g.quadraticCurveTo(214,60,190,74);g.lineTo(0,74);g.fill();g.strokeStyle='#8a6a54';g.setLineDash([4,4]);g.beginPath();g.moveTo(0,62);g.lineTo(190,62);g.stroke();g.setLineDash([]);
  for(const y of[92,146]){q=g.createLinearGradient(0,y-9,0,y+9);q.addColorStop(0,'#c8ccc8');q.addColorStop(.5,'#7f8784');q.addColorStop(1,'#3a403e');g.fillStyle=q;g.fillRect(22,y-9,276,18);g.fillStyle='#1a1c1b';for(let i=0;i<11;i++)g.fillRect(34+i*24,y-3,12,6)}
  g.fillStyle='#b83a2c';g.beginPath();g.moveTo(46,104);g.lineTo(58,122);g.lineTo(34,122);g.fill();g.fillStyle='#e8dcc0';g.font=font(12,'bold');g.textAlign='left';g.fillText('ชิดหน้าสุด',62,122);g.fillText('ถอยสุด',240,122);q=g.createLinearGradient(0,82,0,158);q.addColorStop(0,'#d8b04a');q.addColorStop(1,'#7a5a20');g.fillStyle=q;g.fillRect(34,80,18,78);g.fillStyle='rgba(255,255,255,.35)';g.fillRect(37,82,3,74);
  g.strokeStyle='rgba(122,240,192,.0)';g.fillStyle='#4a3a2c';g.fillRect(56,86,236,3);g.fillRect(56,140,236,3);g.fillStyle='#8a5a34';for(let i=0;i<26;i++)g.fillRect(60+i*9,87+(i%3),5,2);q=g.createLinearGradient(0,176,0,224);q.addColorStop(0,'#3a322a');q.addColorStop(1,'#1a1612');g.fillStyle=q;g.fillRect(0,176,320,48);g.strokeStyle='#5a4e40';for(let i=0;i<40;i++){g.beginPath();g.moveTo(i*8,178);g.lineTo(i*8+4,222);g.stroke()}}},
 belt:{hit:(x,y)=>x>70&&x<250&&y>24&&y<200,fr:[[160,86],[206,60],[120,150],[186,136]],draw(g){
  let q=g.createLinearGradient(0,0,320,224);q.addColorStop(0,'#8a9aa0');q.addColorStop(1,'#5a6a72');g.fillStyle=q;g.fillRect(0,0,320,224);g.strokeStyle='rgba(30,40,46,.35)';for(let i=0;i<9;i++){g.beginPath();g.moveTo(i*40-20,0);g.quadraticCurveTo(i*40+10,110,i*40-30,224);g.stroke()}
  g.fillStyle='#7a8a92';g.fillRect(112,70,104,118);g.strokeStyle='#3f4c54';g.lineWidth=1.5;g.strokeRect(112.5,70.5,103,117);g.setLineDash([4,3]);g.strokeRect(117.5,75.5,93,107);g.setLineDash([]);g.fillStyle='#6a7a82';g.beginPath();g.moveTo(108,62);g.lineTo(220,62);g.lineTo(220,88);g.lineTo(164,102);g.lineTo(108,88);g.fill();g.stroke();g.fillStyle='#d8dce0';g.beginPath();g.arc(164,90,4,0,7);g.fill();
  q=g.createLinearGradient(196,0,208,0);q.addColorStop(0,'#f0d080');q.addColorStop(1,'#8a6420');g.fillStyle='#1a2a4a';g.fillRect(194,34,13,66);g.fillStyle=q;g.fillRect(194,56,13,5);g.fillRect(203,36,3.5,40);g.fillStyle='#c8d4dc';g.fillRect(196,30,9,6);
  g.save();g.translate(160,112);g.rotate(-.62);q=g.createLinearGradient(0,-19,0,19);q.addColorStop(0,'#3a3c40');q.addColorStop(.5,'#1c1e22');q.addColorStop(1,'#0e0f12');g.fillStyle='rgba(0,0,0,.35)';g.fillRect(-230,-14,460,40);g.fillStyle=q;g.fillRect(-230,-19,460,38);g.strokeStyle='#4a4e54';g.lineWidth=1;for(const y of[-14,-9,9,14]){g.beginPath();g.moveTo(-230,y);g.lineTo(230,y);g.stroke()}g.restore();
  g.fillStyle='#d8dce0';g.fillRect(76,176,34,26);g.fillStyle='#b83a2c';g.fillRect(82,182,22,13)}},
 bag:{hit:(x,y)=>x>64&&x<262&&y>44&&y<186,fr:[[120,84],[204,96],[158,150],[96,140]],draw(g){
  g.fillStyle='#26211c';g.fillRect(0,0,320,224);g.strokeStyle='#3f372e';g.lineWidth=2;for(let i=0;i<54;i++){g.beginPath();g.moveTo((i%18)*18+((i/18|0)%2)*9,(i/18|0)*76);g.lineTo((i%18)*18+((i/18|0)%2)*9,(i/18|0)*76+70);g.stroke()}
  g.save();g.translate(163,115);g.rotate(-.07);g.fillStyle='rgba(0,0,0,.5)';g.fillRect(-92,-62,196,138);g.fillStyle='#efe6cc';g.fillRect(-84,-74,176,60);g.strokeStyle='#8a94a4';g.lineWidth=1;for(let i=0;i<4;i++){g.beginPath();g.moveTo(-70,-62+i*11);g.lineTo(78,-62+i*11);g.stroke()}
  const q=g.createLinearGradient(-96,-60,96,66);q.addColorStop(0,'#c83a2e');q.addColorStop(1,'#7a1c18');g.fillStyle=q;g.fillRect(-96,-46,192,112);g.strokeStyle='#e8b850';g.strokeRect(-90.5,-40.5,181,101);g.fillStyle='#9a2a22';g.beginPath();g.moveTo(-96,-46);g.lineTo(96,-46);g.lineTo(0,10);g.fill();g.strokeStyle='#5a1410';g.stroke();
  g.fillStyle='#efe6cc';g.fillRect(-34,22,68,26);g.strokeStyle='#4a100c';g.lineWidth=1.4;g.strokeRect(-34,22,68,26);g.strokeStyle='rgba(60,70,90,.6)';g.lineWidth=1;for(let i=0;i<3;i++){g.beginPath();g.moveTo(-28,28+i*7);g.lineTo(28,28+i*7);g.stroke()}g.restore()}},
 book:{hit:(x,y)=>x>52&&x<270&&y>30&&y<196,fr:[[110,80],[210,80],[160,150],[230,150]],draw(g){
  g.fillStyle='#2c251e';g.fillRect(0,0,320,224);g.fillStyle='rgba(0,0,0,.5)';g.fillRect(56,38,220,166);g.fillStyle='#2f4a5a';g.fillRect(48,28,226,172);const q=g.createLinearGradient(52,0,270,0);q.addColorStop(0,'#efe4c4');q.addColorStop(.48,'#d8c8a0');q.addColorStop(.5,'#a8946c');q.addColorStop(.52,'#e0d2ac');q.addColorStop(1,'#efe4c4');g.fillStyle=q;g.fillRect(54,34,214,160);
  g.strokeStyle='#a8b4b4';g.lineWidth=1;for(let i=0;i<9;i++){g.beginPath();g.moveTo(60,56+i*15);g.lineTo(154,56+i*15);g.moveTo(168,56+i*15);g.lineTo(262,56+i*15);g.stroke()}g.strokeStyle='#2a3a5a';g.lineWidth=2;for(let i=0;i<8;i++){for(let s=0;s<2;s++){let x=64+s*108;g.beginPath();g.moveTo(x,52+i*15);for(let k=0;k<9;k++){x+=5+((i*7+k*3+s)%5);g.lineTo(x,52+i*15+((k+i)%3-1)*3)}g.stroke()}}
  g.fillStyle='rgba(184,58,44,.85)';g.beginPath();g.arc(236,170,15,0,7);g.fill();g.fillStyle='rgba(120,90,50,.25)';g.beginPath();g.ellipse(120,150,44,30,.3,0,7);g.fill()}},
 pole:{hit:(x,y)=>(Math.abs(y-(150-x*.16))<30)||Math.hypot(x-236,y-110)<44,fr:[[236,110],[90,136],[160,124],[284,104]],draw(g){
  g.fillStyle='#3a322a';g.fillRect(0,0,320,224);g.save();g.translate(0,150);g.rotate(-.16);const q=g.createLinearGradient(0,-20,0,20);q.addColorStop(0,'#fff');q.addColorStop(1,'#8a8478');g.fillStyle=q;g.fillRect(-10,-18,360,36);g.fillStyle='#b83428';for(let i=0;i<8;i++){g.beginPath();g.moveTo(i*52-10,-18);g.lineTo(i*52+16,-18);g.lineTo(i*52+4,18);g.lineTo(i*52-22,18);g.fill()}g.fillStyle='rgba(0,0,0,.2)';g.fillRect(-10,10,360,8);g.restore();
  const m=g.createRadialGradient(224,96,4,236,110,40);m.addColorStop(0,'#e8c878');m.addColorStop(1,'#6a4a1c');g.fillStyle=m;g.fillRect(208,86,56,54);g.strokeStyle='#4a3010';g.lineWidth=2;g.strokeRect(208,86,56,54);g.strokeStyle='#c8ccc8';g.lineWidth=8;g.beginPath();g.arc(236,86,18,Math.PI,0);g.stroke();g.fillStyle='#1a120a';g.beginPath();g.arc(236,108,6,0,7);g.fill();g.fillRect(233,110,6,16)}}
};
function dig(el,sp,env){const r=rng(sp.seed),L=sp.lvl,cf=sp.cfg||{},W=320,H=224,NX=32,NY=22,CW=W/NX,CH=H/NY,ob=DOBJ[cf.obj]||DOBJ.watch,RT=.0036-.0003*L,tank=((cf.tank||15)-1.2*L)*1000,need=cf.need||.86,COL=5,ROW=4,MISS=2;
  const fr=shuffle(ob.fr.slice(),r).slice(0,(cf.fragile||2)+(L>1?1:0)).map(([x,y])=>({x,y,hp:1,out:0})),mud=[...Array(NX*NY)].map(()=>.78+r()*.4),tgt=mud.map((_,i)=>ob.hit((i%NX+.5)*CW,((i/NX|0)+.5)*CH)?1:0),NT=tgt.reduce((a,b)=>a+b,0);
  let left=tank,hot=null,broke=0,msg='',dirty=true,t=0,used=0,drops=[],cur=[160,112];const c=base(el,sp,env),steps=Math.round(tank/1000*1.75);
  const clean=()=>mud.reduce((a,m,i)=>a+(tgt[i]&&m<.34?1:0),0)/NT,at=(x,y)=>mud[Math.max(0,Math.min(NY-1,y/CH|0))*NX+Math.max(0,Math.min(NX-1,x/CW|0))];
  shell(el,sp,`${calmBtn()}<div class="mgt"></div><div class="mgdig" style="position:relative"><canvas class="mgcv" aria-label="ของที่ฝังอยู่ในโคลน" style="touch-action:none;cursor:crosshair"></canvas><div class="mgdg" style="position:absolute;inset:0;display:none;grid-template-columns:repeat(${COL},1fr);grid-template-rows:repeat(${ROW},1fr)">${[...Array(COL*ROW)].map((_,i)=>`<button data-m="d${i}" aria-label="ช่อง ${i%COL+1} แถว ${(i/COL|0)+1}" style="min-height:44px;margin:0;padding:0;background:transparent;border:1px solid rgba(255,240,210,.28);border-radius:0"></button>`).join('')}</div></div><p class="mgmsg" aria-live="polite" style="min-height:3em"></p>`);
  const cv=el.querySelector('.mgcv'),g=hidpi(cv,W,H),mk=(w,h)=>{const q=document.createElement('canvas');q.width=w;q.height=h;return q};
  // ภาพของข้างใต้ เนื้อโคลน และหน้ากากความหนา แยกผืนไว้ วาดซ้อนใหม่เฉพาะตอนเปลี่ยน
  const under=mk(W*2,H*2),ug=under.getContext('2d');ug.scale(2,2);ug.fillStyle='#2c251e';ug.fillRect(0,0,W,H);ob.draw(ug);const vg=ug.createRadialGradient(160,112,60,160,112,210);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(8,6,4,.62)');ug.fillStyle=vg;ug.fillRect(0,0,W,H);
  const tex=mk(W*2,H*2),tg=tex.getContext('2d');tg.scale(2,2);const bg=tg.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#8a7050');bg.addColorStop(.5,'#6e573c');bg.addColorStop(1,'#54412c');tg.fillStyle=bg;tg.fillRect(0,0,W,H);
  for(let i=0;i<620;i++){const x=r()*W,y=r()*H,q=1+r()*7;tg.fillStyle=r()<.5?`rgba(40,28,16,${.05+r()*.12})`:`rgba(200,170,120,${.04+r()*.1})`;tg.beginPath();tg.ellipse(x,y,q*1.6,q,r()*3,0,7);tg.fill()}
  // รอยแตกเป็นแผ่นกับใบหญ้า
  tg.lineCap='round';for(let i=0;i<26;i++){let x=r()*W,y=r()*H,a=r()*6.28;tg.strokeStyle='rgba(28,18,10,.55)';tg.lineWidth=1+r()*1.6;tg.beginPath();tg.moveTo(x,y);for(let k=0;k<5;k++){a+=(r()-.5)*1.3;x+=Math.cos(a)*(9+r()*14);y+=Math.sin(a)*(9+r()*14);tg.lineTo(x,y)}tg.stroke()}
  for(let i=0;i<14;i++){const x=r()*W,y=r()*H;tg.strokeStyle='rgba(84,100,52,.7)';tg.lineWidth=2;tg.beginPath();tg.moveTo(x,y);tg.quadraticCurveTo(x+12*(r()-.5),y+10,x+26*(r()-.5),y+22*r());tg.stroke()}
  const mask=mk(NX,NY),mg=mask.getContext('2d'),lay=mk(W*2,H*2),lg=lay.getContext('2d'),im=mg.createImageData(NX,NY);
  function layer(){for(let i=0;i<mud.length;i++){const a=Math.max(0,Math.min(1,(mud[i]-.12)*1.7));im.data[i*4]=20;im.data[i*4+1]=12;im.data[i*4+2]=6;im.data[i*4+3]=a*255}mg.putImageData(im,0,0);lg.globalCompositeOperation='source-over';lg.clearRect(0,0,W*2,H*2);lg.imageSmoothingEnabled=true;lg.imageSmoothingQuality='high';lg.drawImage(mask,0,0,W*2,H*2);lg.globalCompositeOperation='source-in';lg.drawImage(tex,0,0);dirty=false}
  function draw(){if(dirty)layer();g.drawImage(under,0,0,W,H);g.globalAlpha=.42;g.drawImage(mask,3,4,W,H);g.globalAlpha=1;g.drawImage(lay,0,0,W,H);
    fr.forEach(f=>{const m=at(f.x,f.y),p=.5+.5*Math.sin(t/230);if(f.out){g.strokeStyle='#ff6a4a';g.lineWidth=2;g.beginPath();g.moveTo(f.x-11,f.y-8);g.lineTo(f.x+2,f.y+1);g.lineTo(f.x-4,f.y+11);g.moveTo(f.x+2,f.y+1);g.lineTo(f.x+12,f.y-4);g.stroke();return}
      g.setLineDash([5,4]);g.strokeStyle=m<.34?`rgba(255,${(90+120*f.hp)|0},90,${.65+.35*p})`:'rgba(255,226,160,.6)';g.lineWidth=2;g.beginPath();g.arc(f.x,f.y,17+p*1.5,0,7);g.stroke();g.setLineDash([]);if(f.hp<1){g.strokeStyle='#ff8a5a';g.lineWidth=4;g.beginPath();g.arc(f.x,f.y,17,-1.57,-1.57+6.28*f.hp);g.stroke()}});
    if(hot&&!CALM){const [x,y]=cur,q=g.createLinearGradient(W+20,H+30,x,y);q.addColorStop(0,'rgba(190,226,240,.05)');q.addColorStop(1,'rgba(214,240,250,.6)');g.fillStyle=q;g.beginPath();g.moveTo(W+8,H-34);g.lineTo(x-13,y-13);g.arc(x,y,17,3.9,.9);g.lineTo(W-34,H+8);g.fill();const s=g.createRadialGradient(x,y,2,x,y,28);s.addColorStop(0,'rgba(255,255,255,.7)');s.addColorStop(1,'rgba(200,236,250,0)');g.fillStyle=s;g.beginPath();g.arc(x,y,28,0,7);g.fill()}
    drops.forEach(d=>{g.fillStyle=d.m?`rgba(110,84,54,${d.a})`:`rgba(222,242,250,${d.a})`;g.beginPath();g.ellipse(d.x,d.y,d.r,d.r*1.5,0,0,7);g.fill()})}
  function ui(){const n=clean();el.querySelector('.mgt').innerHTML=timerBar(left,tank,(CALM?'น้ำในถังเหลือ '+Math.max(0,Math.ceil(left/tank*steps))+' ครั้ง':'แถบบนคือน้ำในถัง')+' · เห็นแล้ว '+Math.min(100,Math.round(n/need*100))+'%'+(fr.length?' · จุดเปราะแตกไป '+broke+' จาก '+MISS:''));el.querySelector('.mgmsg').textContent=msg;el.querySelector('.mgdg').style.display=CALM?'grid':'none'}
  function wash(x,y,dt,R){for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const q=Math.hypot((i+.5)*CW-x,(j+.5)*CH-y)/R;if(q<1){const k=j*NX+i;mud[k]=Math.max(0,mud[k]-dt*RT*(1-q*q*.72));if(j<NY-1&&q<.5)mud[k+NX]=Math.max(0,mud[k+NX]-dt*.0006)}}dirty=true;
    fr.forEach(f=>{if(f.out||Math.hypot(f.x-x,f.y-y)>24||at(f.x,f.y)>=.34)return;f.hp-=dt/(420-60*L);if(f.hp<=0){f.hp=0;f.out=1;broke++;msg='แตกไปหนึ่งจุด ย้ายมือให้เร็วกว่านี้ตอนเห็นวงแหวน';env.sfx('bad')}else msg='ตรงวงแหวนเปราะ สะอาดแล้วย้ายมือเลย'})}
  function check(){if(c.over)return;if(broke>=MISS){draw();ui();return c.end('fail')}if(clean()>=need){draw();ui();return c.end('win')}if(left<=0){left=0;draw();ui();return c.end('fail')}}
  const pos=e=>{const b=cv.getBoundingClientRect();return[(e.clientX-b.left)/b.width*W,(e.clientY-b.top)/b.height*H]};
  cv.addEventListener('pointerdown',e=>{if(CALM||c.over)return;if(e.cancelable)e.preventDefault();cur=pos(e);hot=1;env.sfx('click');try{cv.setPointerCapture(e.pointerId)}catch(_){}});cv.addEventListener('pointermove',e=>{if(!hot||CALM)return;if(e.cancelable)e.preventDefault();cur=pos(e)});['pointerup','pointercancel','lostpointercapture'].forEach(k=>cv.addEventListener(k,()=>{hot=null}));
  // แบบไม่จับเวลา: หนึ่งแตะล้างหนึ่งช่อง ช่องที่สะอาดแล้วและมีจุดเปราะ แตะซ้ำจะแตก
  c.act=m=>{if(c.over)return;if(m==='calm'){calmFlip(el);hot=null;msg=CALM?'แตะทีละช่อง ช่องที่มีวงแหวนแตะสองครั้งพอ':'';draw();return ui()}const q=/^d(\d+)$/.exec(m);if(!q||!CALM)return;const i=+q[1],x=(i%COL+.5)*W/COL,y=((i/COL|0)+.5)*H/ROW;left-=tank/steps;used++;msg='';env.sfx('click');
    for(let b=0;b<NY;b++)for(let a=0;a<NX;a++){const px=(a+.5)*CW,py=(b+.5)*CH;if(Math.abs(px-x)<=W/COL/2+3&&Math.abs(py-y)<=H/ROW/2+3)mud[b*NX+a]=Math.max(0,mud[b*NX+a]-.62)}dirty=true;
    fr.forEach(f=>{if(f.out||Math.abs(f.x-x)>W/COL/2||Math.abs(f.y-y)>H/ROW/2)return;f.n=(f.n||0)+1;if(f.n>=3){f.hp=0;f.out=1;broke++;msg='แตกไปหนึ่งจุด ช่องที่มีวงแหวนแตะสองครั้งพอ';env.sfx('bad')}else if(f.n===2){f.hp=.35;msg='ช่องนี้สะอาดแล้ว อย่าแตะซ้ำ'}});draw();ui();check()};
  let k=0;c.loop(dt=>{t+=dt;if(hot&&!CALM){left-=dt;wash(cur[0],cur[1],dt,31);if(drops.length<70)for(let i=0;i<3;i++)drops.push({x:cur[0]+(Math.random()-.5)*20,y:cur[1]+(Math.random()-.5)*16,vx:(Math.random()-.5)*150,vy:-60-Math.random()*90,a:.8,r:1+Math.random()*2.2,m:at(cur[0],cur[1])>.3&&Math.random()<.7})}
    drops=drops.filter(d=>{d.x+=d.vx*dt/1000;d.y+=d.vy*dt/1000;d.vy+=420*dt/1000;d.a-=dt/900;return d.a>0&&d.y<H+8});if(++k%8===0)ui();if(hot||drops.length||k%3===0)draw();if(hot&&!CALM)check()});draw();ui();
  c.state=()=>({type:'dig',obj:cf.obj||'watch',fr:fr.map(f=>f.x+'.'+f.y+'.'+f.out),n:Math.round(clean()*100),broke,used,left:Math.round(left),calm:CALM,over:c.over});
  // ตัวช่วยทดสอบ: ล้างจริงทีละช่องที่ยังสกปรกโดยไม่แช่จุดเปราะ
  c.solve=stay=>{let z=0;while(!c.over&&z++<900){let b=-1,bv=.34;mud.forEach((m,i)=>{if(tgt[i]&&m>=bv){bv=m;b=i}});if(b<0){check();break}left-=16;wash((b%NX+.5)*CW,((b/NX|0)+.5)*CH,16,31);if(clean()>=need||left<=0||broke>=MISS)check()}if(!c.over)c.end('win');draw();ui&&!c.over&&ui();if(!stay)c.ok()};c.fail=stay=>{if(!c.over)c.end('fail');if(!stay)c.ok()};c.dig={wash,clean,fr};return c}

// ---------- q) ส่องฟิล์มกับเทียน: ลากดวงไฟไปหลังแผ่นฟิล์ม หาของที่บอกทีละอย่าง แช่ที่เดียวนานฟิล์มไหม้ ----------
// cfg {obj:'hall|desks|paper', burn วินาทีของเทียน} · แบบไม่จับเวลา: แตะทีละช่อง
const FOBJ={
 // หน้าสี่สิบเจ็ดของสมุดเล่มแรก ใต้รอยหมึก (s42)
 ink42:{tg:[[160,132,24,'รอยปลายนิ้วชั้นบนสุด'],[96,134,24,'ตัวหนังสือตัวแรกใต้หมึก'],[262,134,24,'คำที่อยู่ท้ายบรรทัดนั้น'],[52,196,26,'รอยไม้บรรทัดที่ขอบล่าง']],draw(g){
  g.fillStyle='#ecdfbd';g.fillRect(0,0,320,224);for(let i=0;i<240;i++){g.fillStyle=`rgba(150,118,66,${.04+(i*7%10)/100})`;g.fillRect((i*73)%320,(i*41)%224,2+(i%4),1)}g.strokeStyle='#a8946a';g.lineWidth=1;for(let y=36;y<224;y+=32){g.beginPath();g.moveTo(8,y+10);g.lineTo(312,y+10);g.stroke()}g.beginPath();g.moveTo(232,8);g.lineTo(232,216);g.stroke();
  g.fillStyle='#35281a';g.textAlign='left';g.font=font(17,'bold');[['พ่อ','ตาย'],['แม่','ยังอยู่'],['ยืนยง   8 ขวบ','ยังอยู่']].forEach((r,i)=>{g.fillText(r[0],22,38+i*32);g.fillText(r[1],242,38+i*32)});g.fillText('6 ขวบ',176,140);g.fillText('ตาย',246,140);
  g.fillStyle='rgba(53,40,26,.55)';g.font=font(24,'bold');g.fillText('ค',86,142);for(let k=0;k<3;k++){g.strokeStyle='rgba(53,40,26,.25)';g.lineWidth=3;g.beginPath();g.moveTo(108+k*14,126);g.bezierCurveTo(116+k*14,120,104+k*14,144,114+k*14,142);g.stroke()}
  for(let k=0;k<26;k++){g.fillStyle='rgba(24,18,20,.07)';g.beginPath();g.ellipse(134+Math.sin(k*2.3)*9,132+Math.cos(k*1.7)*5,38-(k%5),17-(k%4),Math.sin(k)*.2,0,7);g.fill()}g.strokeStyle='rgba(240,226,190,.5)';g.lineWidth=1.1;for(let k=1;k<6;k++){g.beginPath();g.ellipse(160,132,k*3.6,k*2.8,.3,0,7);g.stroke()}
  g.fillText('',0,0);g.fillStyle='rgba(53,40,26,.7)';g.fillRect(14,188,96,2.4);g.beginPath();g.moveTo(14,188);g.lineTo(22,196);g.lineTo(14,204);g.fill();g.strokeStyle='rgba(53,40,26,.35)';g.lineWidth=1.2;for(let k=0;k<9;k++){g.beginPath();g.moveTo(20+k*10,188);g.lineTo(20+k*10,k%5?193:198);g.stroke()}}},
 // กระดานดำบนดอยที่ลบไม่หมด (s39)
 board:{tg:[[96,54,26,'หัวข้อที่ลบไม่หมด'],[206,104,30,'คำที่ถูกเขียนย้ำหลายรอบ'],[92,150,28,'เลขข้อของคนพูด'],[258,176,22,'ชอล์กแดงที่มุมกระดาน']],draw(g){
  const q=g.createLinearGradient(0,0,320,224);q.addColorStop(0,'#24463a');q.addColorStop(1,'#16302a');g.fillStyle=q;g.fillRect(0,0,320,224);for(let i=0;i<150;i++){g.fillStyle=`rgba(220,235,225,${.015+(i*7%10)/420})`;g.fillRect((i*71)%330-20,(i*47)%224,40+(i*13)%70,2+(i%5))}
  g.strokeStyle='#8a5a30';g.lineWidth=9;g.strokeRect(4,4,312,216);g.textAlign='left';g.fillStyle='rgba(236,244,236,.72)';g.font=font(17,'bold');g.fillText('พูดให้ตรงกัน',52,60);g.fillStyle='rgba(236,244,236,.5)';g.font=font(15);g.fillText('เผาใบไม้ค่ะ/ครับ',40,92);
  g.fillStyle='rgba(248,250,240,.86)';g.font=font(18,'bold');g.fillText('หลังกลองเพล',158,110);g.fillStyle='rgba(248,250,240,.3)';g.fillText('หลังกลองเพล',160,112);g.fillStyle='rgba(236,244,236,.5)';g.font=font(15);g.fillText('ตอนเย็นทุกเดือน',160,134);
  for(let i=0;i<7;i++){g.fillStyle=`rgba(236,244,236,${.62-i*.045})`;g.fillText(String(i+1),44+i*17,154);g.fillText(String(i+8),44+i*17,176)}g.strokeStyle='rgba(240,120,100,.8)';g.lineWidth=2.4;g.beginPath();g.ellipse(258,176,22,13,-.1,0,7);g.stroke();g.fillStyle='rgba(240,120,100,.85)';g.font=font(15,'bold');g.fillText('เพล',246,181)}},
 // บันทึกเวรที่ถูกขูดแล้วเขียนทับ (s38)
 duty:{tg:[[88,60,24,'บรรทัดแรกของวัน'],[84,116,28,'เลขที่ซ่อนอยู่ใต้เลข'],[214,116,28,'คำที่ถูกขูดออก'],[250,176,24,'ช่องลงชื่อ']],draw(g){
  g.fillStyle='#efe6cc';g.fillRect(0,0,320,224);for(let i=0;i<230;i++){g.fillStyle=`rgba(150,122,72,${.05+(i*7%10)/100})`;g.fillRect((i*67)%320,(i*43)%224,2+(i%4),1)}g.strokeStyle='#a8925e';g.lineWidth=1.2;for(let i=0;i<7;i++){g.beginPath();g.moveTo(22,42+i*28);g.lineTo(300,42+i*28);g.stroke()}for(const x of[22,144,300]){g.beginPath();g.moveTo(x,18);g.lineTo(x,210);g.stroke()}
  g.textAlign='left';g.fillStyle='#4a3a22';g.font=font(12,'bold');g.fillText('เวลา',30,36);g.fillText('ที่ไหน',152,36);g.fillStyle='#2a3050';g.font=font(16);g.fillText('17:10',64,65);g.fillText('ห้องแฟ้ม',154,65);
  for(const [x,w] of[[50,72],[152,120]]){const q=g.createRadialGradient(x+w/2,114,4,x+w/2,114,w/1.7);q.addColorStop(0,'rgba(255,253,244,.98)');q.addColorStop(.7,'rgba(255,253,244,.8)');q.addColorStop(1,'rgba(255,253,244,0)');g.fillStyle=q;g.fillRect(x-14,97,w+28,30)}
  g.fillStyle='rgba(150,60,40,.62)';g.font=font(17,'bold');g.fillText('21:20',62,122);g.fillText('จากบ้านเสี่ย',156,122);g.fillStyle='rgba(42,48,80,.55)';g.font=font(16);g.fillText('20:00',66,119);g.fillText('บ้านพัก',160,118);
  g.fillStyle='#2a3050';g.fillText('01:50',64,149);g.fillText('ถูกปลุก',154,149);g.strokeStyle='#2a3050';g.lineWidth=2;g.beginPath();g.moveTo(222,180);g.bezierCurveTo(232,156,240,196,250,172);g.bezierCurveTo(260,152,264,190,286,172);g.stroke()}},
 // ซองจากคนซื้อ: มีคำสามคำข้างบน เส้นข้างล่าง ตรงกลางว่าง
 env:{tg:[[112,48,26,'ตัวหนังสือที่หัวกระดาษ'],[160,112,34,'เนื้อความตรงกลาง'],[214,172,26,'เส้นข้างล่าง'],[66,150,22,'รอยพับของกระดาษ']],draw(g){
  g.fillStyle='#c8a878';g.fillRect(0,0,320,224);for(let i=0;i<220;i++){g.fillStyle=`rgba(110,80,40,${.05+(i*7%10)/110})`;g.fillRect((i*73)%320,(i*41)%224,3+(i%5),1)}g.strokeStyle='#9a7a4c';g.lineWidth=2;g.beginPath();g.moveTo(0,0);g.lineTo(160,86);g.lineTo(320,0);g.stroke();
  g.fillStyle='#f6eed8';g.fillRect(34,22,252,184);g.strokeStyle='#b8a47c';g.lineWidth=1.2;g.strokeRect(34,22,252,184);g.beginPath();g.moveTo(34,84);g.lineTo(286,84);g.moveTo(34,146);g.lineTo(286,146);g.stroke();
  g.textAlign='left';g.fillStyle='#2c2418';g.font=font(17,'bold');g.fillText('แบบ รับ ของ',68,54);g.strokeStyle='#2c2418';g.lineWidth=2;g.beginPath();g.moveTo(166,180);g.lineTo(268,180);g.stroke()}},
 // ใบงานพิมพ์ดีดบนกระดาษจดหมายที่ถูกตัดหัว ลายน้ำรูปร่มอยู่กลางแผ่น (s35)
 umb4:{tg:[[60,24,24,'ขอบบนที่ถูกตัด'],[160,150,32,'ลายน้ำกลางแผ่น'],[92,72,22,'ตัว ก ที่หางขาด'],[262,146,24,'รอยพับ']],draw(g){
  g.fillStyle='#6a5238';g.fillRect(0,0,320,224);g.fillStyle='#f4eeda';g.fillRect(26,18,268,190);for(let i=0;i<180;i++){g.fillStyle=`rgba(150,130,90,${.04+(i*7%10)/140})`;g.fillRect(28+(i*67)%262,20+(i*43)%184,2+(i%4),1)}
  g.strokeStyle='#8a7a56';g.lineWidth=1.6;g.setLineDash([5,3]);g.beginPath();g.moveTo(26,19);g.lineTo(294,19);g.stroke();g.setLineDash([]);
  for(const y of[82,146]){g.fillStyle='rgba(120,100,60,.32)';g.fillRect(26,y-2,268,2);g.fillStyle='#fffdf4';g.fillRect(26,y,268,2)}
  g.strokeStyle='rgba(120,130,120,.55)';g.lineWidth=2.6;g.beginPath();g.arc(160,152,28,Math.PI,0);for(let k=0;k<4;k++)g.arc(181-k*14,152,7,0,Math.PI,true);g.stroke();g.beginPath();for(const x of[146,160,174]){g.moveTo(160,124);g.quadraticCurveTo(x,134,x,150)}g.moveTo(160,150);g.lineTo(160,178);g.arc(154,178,6,0,Math.PI);g.stroke();
  g.fillStyle='#2a2620';g.textAlign='left';g.font=font(16);g.fillText('ปลดราว',48,58);g.fillText('กวนเฟรม',84,78);g.fillText('คืนนี้เท่านั้น',48,110);g.fillStyle='#f4eeda';g.fillRect(90,76,4,4);g.fillStyle='#2a2620';g.font=font(12);g.fillText('คนสั่ง',204,196);g.strokeStyle='#2a2620';g.lineWidth=1;g.beginPath();g.moveTo(236,197);g.lineTo(284,197);g.stroke()}},
 // หน้าที่เหลืออยู่ในสมุดรับศพ รอยกดของปากกาจากหน้าที่ถูกฉีก (s34)
 roll28:{tg:[[30,62,24,'ขอบของหน้าที่ถูกฉีก'],[176,72,26,'รอยกดของชื่อแรก'],[132,132,26,'ชื่อที่มีคำว่าครู'],[258,176,26,'ช่องผู้เข็น']],draw(g){
  g.fillStyle='#ece0c0';g.fillRect(0,0,320,224);for(let i=0;i<240;i++){g.fillStyle=`rgba(150,118,66,${.05+(i*7%10)/90})`;g.fillRect((i*67)%320,(i*43)%224,2+(i%4),1)}
  g.fillStyle='#cbb88c';g.fillRect(0,0,20,224);for(let k=0;k<2;k++){g.fillStyle=k?'#f7efd8':'#d9c89c';g.beginPath();g.moveTo(20+k*8,0);for(let y=0;y<=224;y+=8)g.lineTo(26+k*8+((y*13+k*5)%9),y);g.lineTo(20+k*8,224);g.fill()}
  g.strokeStyle='#a8925e';g.lineWidth=1.2;for(let i=0;i<7;i++){g.beginPath();g.moveTo(48,52+i*26);g.lineTo(306,52+i*26);g.stroke()}for(const x of[48,92,214,306]){g.beginPath();g.moveTo(x,30);g.lineTo(x,208);g.stroke()}
  g.textAlign='left';g.fillStyle='#4a3a22';g.font=font(11,'bold');g.fillText('เลขที่',54,46);g.fillText('ชื่อ',100,46);g.fillText('ผู้เข็น',222,46);
  const nm=['ประยูร','ทองใบ','ครูสนั่น','หนูเล็ก','บุญเรือน','เฒ่าแก้ว'];nm.forEach((t,i)=>{const y=71+i*26;g.font=font(15);g.fillStyle='rgba(255,252,240,.95)';g.fillText(t,105,y+1.4);g.fillStyle='rgba(96,70,30,.72)';g.fillText(t,104,y);g.font=font(12);g.fillText(String(i+1),64,y);g.fillStyle='rgba(255,252,240,.95)';g.fillText('เจิม',239,y+1.2);g.fillStyle='rgba(96,70,30,.72)';g.fillText('เจิม',238,y)})}},
 // draw(g) ภาพจริงเต็มผืน 320x224 (ตัวเกมกลับสีเป็นฟิล์มเอง) · tg ของที่ต้องหาตามลำดับ [x, y, รัศมี, ชื่อ]
 hall:{tg:[[62,52,24,'นาฬิกา'],[214,96,26,'คนที่กำลังลงบันได'],[238,122,22,'ของที่หนีบอยู่ใต้แขน'],[190,60,22,'แขนเสื้อ']],draw(g){
  g.fillStyle='#8a6844';g.fillRect(0,0,320,224);for(let i=0;i<20;i++){g.fillStyle=i%2?'#7c5c3a':'#92704a';g.fillRect(i*16,0,15,150)}g.fillStyle='#5a4028';g.fillRect(0,150,320,74);for(let i=0;i<9;i++){g.strokeStyle='#3f2c1a';g.lineWidth=1;g.beginPath();g.moveTo(160+(i-4)*22,150);g.lineTo(160+(i-4)*74,224);g.stroke()}
  g.fillStyle='#3a2616';g.beginPath();g.arc(62,52,22,0,7);g.fill();g.fillStyle='#f4ecd6';g.beginPath();g.arc(62,52,18,0,7);g.fill();for(let i=0;i<12;i++){const a=i*Math.PI/6;g.fillStyle='#2a1c10';g.fillRect(62+Math.sin(a)*15-1,52-Math.cos(a)*15-1,2,2)}
  const h=(a,l,w)=>{g.strokeStyle='#1a120a';g.lineWidth=w;g.beginPath();g.moveTo(62,52);g.lineTo(62+Math.sin(a)*l,52-Math.cos(a)*l);g.stroke()};h((11+50/60)*Math.PI/6,9,3);h(50*Math.PI/30,14,2);
  for(let i=0;i<8;i++){g.fillStyle=i%2?'#6e4c2c':'#7d5935';g.fillRect(150+i*20,150-i*13,170-i*20,13);g.fillStyle='#a03c34';g.fillRect(150+i*20,150-i*13,20,4)}g.strokeStyle='#3a2414';g.lineWidth=5;g.beginPath();g.moveTo(146,112);g.lineTo(312,4);g.stroke();for(let i=0;i<9;i++){g.lineWidth=2;g.beginPath();g.moveTo(152+i*19,150-i*12.3);g.lineTo(152+i*19,108-i*12.3);g.stroke()}
  g.fillStyle='#e8c8a0';g.beginPath();g.arc(212,46,9,0,7);g.fill();g.fillStyle='#1c130c';g.beginPath();g.arc(212,42,9.5,Math.PI,0);g.fill();g.fillStyle='#f4f2ea';g.beginPath();g.moveTo(198,58);g.lineTo(227,58);g.lineTo(230,102);g.lineTo(196,102);g.fill();g.beginPath();g.moveTo(199,58);g.lineTo(182,66);g.lineTo(188,78);g.lineTo(202,70);g.fill();g.fillStyle='#cfd8dc';for(let i=0;i<9;i++)g.fillRect(183+i*1.7,62+(i*5)%13,3,2);
  g.fillStyle='#2c3440';g.fillRect(198,102,12,40);g.fillRect(215,102,12,34);g.fillStyle='#f0dcae';g.save();g.translate(238,112);g.rotate(.18);for(let i=0;i<6;i++){g.fillStyle=i%2?'#f7ecc8':'#d8c692';g.fillRect(-15+i,-13+i*3.4,29,3)}g.strokeStyle='#8a3a2c';g.lineWidth=2;g.beginPath();g.moveTo(0,-14);g.lineTo(3,10);g.stroke();g.restore();
  g.fillStyle='#4a3018';g.fillRect(0,120,120,36);g.fillStyle='#8a6038';g.fillRect(-4,114,128,8);g.fillStyle='#e8e0cc';g.fillRect(40,108,34,6);for(let i=0;i<8;i++){g.fillStyle=['#c8503a','#e0b048','#4a8a9a','#efe4cc'][i%4];g.beginPath();g.moveTo(96+i*28,8+(i%3)*2);g.lineTo(114+i*28,8+(i%3)*2);g.lineTo(105+i*28,24);g.fill()}}},
 queue:{tg:[[86,104,24,'ปากกาที่หัวแถว'],[128,136,24,'กระดาษที่ไม่มีตัวหนังสือ'],[206,112,22,'กำไล'],[258,46,24,'ดวงไฟที่ลอยอยู่ริมภาพ']],draw(g){
  let q=g.createLinearGradient(0,0,0,224);q.addColorStop(0,'#6a4c30');q.addColorStop(1,'#a07a4c');g.fillStyle=q;g.fillRect(0,0,320,224);for(let i=0;i<7;i++){g.fillStyle='#4a3220';g.fillRect(i*52+4,0,8,160)}g.fillStyle='#3e2a1a';g.fillRect(0,14,320,8);
  for(let i=0;i<6;i++){const x=20-i*0+i*9,h=60-i*3;g.fillStyle=['#4a5a6a','#6a4a4a','#5a6a4a','#7a6a4a','#4a4a6a','#6a5a6a'][i];g.fillRect(4+i*8-10,86-i*4,22,70);g.fillStyle='#c89a70';g.beginPath();g.arc(1+i*8,78-i*4,7,0,7);g.fill()}
  g.fillStyle='#e8e0cc';g.fillRect(58,84,30,56);g.fillStyle='#d9a77c';g.beginPath();g.arc(74,72,11,0,7);g.fill();g.fillStyle='#e4e0d8';g.beginPath();g.arc(74,69,11.4,Math.PI,0);g.fill();g.fillStyle='#e8e0cc';g.save();g.translate(84,94);g.rotate(.5);g.fillRect(0,0,20,8);g.restore();g.strokeStyle='#16243a';g.lineWidth=3;g.beginPath();g.moveTo(84,100);g.lineTo(98,120);g.stroke();
  g.fillStyle='#8a5e36';g.fillRect(50,142,230,12);g.fillStyle='#6a4628';g.fillRect(58,154,10,60);g.fillRect(262,154,10,60);g.save();g.translate(104,128);g.transform(1,0,-.35,1,0,0);g.fillStyle='#fbf6e6';g.fillRect(6,0,48,16);g.strokeStyle='#b8ac8c';g.strokeRect(6,0,48,16);g.restore();
  g.fillStyle='#a04860';g.fillRect(190,82,34,60);g.fillStyle='#d9a77c';g.beginPath();g.arc(216,64,11,0,7);g.fill();g.fillStyle='#1c130c';g.beginPath();g.arc(220,62,13,0,7);g.fill();g.fillStyle='#f0e6c8';g.fillRect(184,92,30,38);g.strokeStyle='#c8b88c';for(let i=0;i<4;i++)g.strokeRect(184+i,92+i,30,38);g.fillStyle='#d9a77c';g.fillRect(196,108,22,8);g.strokeStyle='#f4c838';g.lineWidth=4;g.beginPath();g.ellipse(206,112,4,8,0,0,7);g.stroke();
  const l=g.createRadialGradient(258,46,2,258,46,46);l.addColorStop(0,'#fff8dc');l.addColorStop(.3,'#ffd888');l.addColorStop(1,'rgba(255,200,110,0)');g.fillStyle=l;g.fillRect(212,0,92,92);g.fillStyle='#4a4436';g.fillRect(251,57,14,5);g.fillRect(252,30,12,4)}},
 desks:{tg:[[70,118,30,'โต๊ะเรียนบนกระบะ'],[250,60,22,'ดวงจันทร์'],[196,122,26,'คนถือกระดาษ'],[128,160,22,'ป้ายทะเบียน']],draw(g){
  let q=g.createLinearGradient(0,0,0,150);q.addColorStop(0,'#1c2a4a');q.addColorStop(1,'#4a5a7a');g.fillStyle=q;g.fillRect(0,0,320,224);g.fillStyle='#f4ecd0';g.beginPath();g.arc(250,58,15,0,7);g.fill();g.fillStyle='#2a3a4a';g.beginPath();g.moveTo(0,110);for(let i=0;i<=16;i++)g.lineTo(i*20,96+Math.sin(i*1.3)*12);g.lineTo(320,224);g.lineTo(0,224);g.fill();g.fillStyle='#6a5a44';g.fillRect(0,168,320,56);
  g.fillStyle='#7a8a8a';g.fillRect(20,130,130,26);g.fillStyle='#5a6a6a';g.fillRect(150,104,42,52);g.fillStyle='#c8dce4';g.fillRect(158,110,28,20);g.fillStyle='#1a1a1a';for(const x of[48,120,172]){g.beginPath();g.arc(x,160,14,0,7);g.fill();g.fillStyle='#8a8a8a';g.beginPath();g.arc(x,160,6,0,7);g.fill();g.fillStyle='#1a1a1a'}
  for(let i=0;i<5;i++){g.fillStyle=i%2?'#c89a5a':'#b0824a';g.fillRect(28+i*22,104-(i%2)*14,24,6);g.fillRect(30+i*22,110-(i%2)*14,3,20);g.fillRect(47+i*22,110-(i%2)*14,3,20)}g.fillStyle='#f0ecd8';g.fillRect(116,152,26,11);g.fillStyle='#222';for(let i=0;i<5;i++)g.fillRect(119+i*4,155,3,5);
  g.fillStyle='#e8c8a0';g.beginPath();g.arc(206,96,8,0,7);g.fill();g.fillStyle='#17110c';g.beginPath();g.arc(206,93,8.5,Math.PI,0);g.fill();g.fillStyle='#f4f2ea';g.fillRect(195,105,23,36);g.fillStyle='#2c3440';g.fillRect(196,141,9,28);g.fillRect(208,141,9,28);g.fillStyle='#f0dcae';g.fillRect(182,116,24,16);g.strokeStyle='#8a7a5a';for(let i=0;i<4;i++){g.beginPath();g.moveTo(184,119+i*3.4);g.lineTo(204,119+i*3.4);g.stroke()}}},
 paper:{tg:[[96,56,26,'วันที่'],[214,104,28,'จำนวนชุด'],[230,170,30,'รอยกดตรงช่องผู้ซื้อ']],draw(g){
  g.fillStyle='#efe4c6';g.fillRect(0,0,320,224);for(let i=0;i<260;i++){g.fillStyle=`rgba(150,120,70,${.05+(i*7%10)/90})`;g.fillRect((i*73)%320,(i*41)%224,2+(i%4),1)}g.strokeStyle='#a89468';g.lineWidth=1.4;g.strokeRect(20,18,280,190);for(const y of[76,130,150])g.strokeRect(20,y,280,.5);g.beginPath();g.moveTo(170,76);g.lineTo(170,130);g.stroke();
  g.fillStyle='#3a3020';g.textAlign='left';g.font=font(15,'bold');g.fillText('ใบเสร็จรับเงิน',118,38);g.font=font(12);g.fillText('ม.ค. 2549',70,60);g.fillText('กระดาษเก่า',44,104);g.fillText('43 ชุด',194,108);g.fillText('ผู้ขาย',40,146);g.fillText('ผู้ซื้อ',176,146);g.strokeStyle='#28406a';g.lineWidth=2;g.beginPath();g.moveTo(44,176);g.bezierCurveTo(56,150,66,196,78,172);g.bezierCurveTo(92,152,96,190,126,170);g.stroke();
  for(let k=0;k<2;k++){g.strokeStyle=k?'rgba(255,255,255,.8)':'rgba(120,92,48,.75)';g.lineWidth=3;g.beginPath();g.ellipse(230+k*1.6,174+k*1.6,27,20,-.2,0,7);g.stroke()}for(let i=0;i<14;i++){const a=i*Math.PI/7;g.fillStyle='rgba(120,92,48,.7)';g.beginPath();g.arc(230+Math.cos(a)*27,174+Math.sin(a)*20,2.6,0,7);g.fill()}}}
};
function film(el,sp,env){const L=sp.lvl,cf=sp.cfg||{},W=320,H=224,ob=FOBJ[cf.obj]||FOBJ.hall,TG=ob.tg,COL=5,ROW=4,R=46,total=((cf.burn||28)-2.5*L)*1000,HOLD=850,HOT=1500-150*L,MISS=2;
  let left=total,hot=null,cur=[160,196],n=0,held=0,stay=0,anchor=[160,196],burns=[],msg='',t=0,used=0;const c=base(el,sp,env),steps=TG.length*4-L;
  shell(el,sp,`${calmBtn()}<div class="mgt"></div><p class="mgfind" aria-live="polite" style="margin:4px 0;font-weight:600"></p><div style="position:relative"><canvas class="mgcv" aria-label="แผ่นที่ต้องส่องกับเทียน" style="touch-action:none;cursor:crosshair"></canvas><div class="mgdg" style="position:absolute;inset:0;display:none;grid-template-columns:repeat(${COL},1fr);grid-template-rows:repeat(${ROW},1fr)">${[...Array(COL*ROW)].map((_,i)=>`<button data-m="d${i}" aria-label="ช่อง ${i%COL+1} แถว ${(i/COL|0)+1}" style="min-height:44px;margin:0;padding:0;background:transparent;border:1px solid rgba(255,220,170,.28);border-radius:0"></button>`).join('')}</div></div><p class="mgmsg" aria-live="polite" style="min-height:3em"></p>`);
  const cv=el.querySelector('.mgcv'),g=hidpi(cv,W,H),mk=()=>{const q=document.createElement('canvas');q.width=W*2;q.height=H*2;const x=q.getContext('2d');x.scale(2,2);return [q,x]},plain=cf.obj==='paper'||cf.obj==='duty';
  // ภาพจริง กับภาพกลับสีแบบฟิล์มเนกาทีฟ (แผ่นกระดาษไม่กลับสี แค่มืดจนกว่าจะมีไฟ)
  const [pos,pg]=mk(),[neg,ng]=mk();ob.draw(pg);ng.drawImage(pos,0,0,W,H);if(!plain){ng.globalCompositeOperation='difference';ng.fillStyle='#fff';ng.fillRect(0,0,W,H);ng.globalCompositeOperation='multiply';ng.fillStyle='#ff9a4e';ng.fillRect(0,0,W,H)}else{ng.globalCompositeOperation='multiply';ng.fillStyle='#d8a868';ng.fillRect(0,0,W,H)}ng.globalCompositeOperation='source-over';
  if(!plain)for(const y of[3,H-11])for(let i=0;i<20;i++){ng.fillStyle='#fff2d8';ng.fillRect(5+i*16,y,8,8)}
  const [lit,lg]=mk(),near=(x,y)=>n<TG.length&&Math.hypot(TG[n][0]-x,TG[n][1]-y)<TG[n][2];
  function draw(){g.globalCompositeOperation='source-over';g.fillStyle='#0b0705';g.fillRect(0,0,W,H);g.globalAlpha=plain?.10:.07;g.drawImage(neg,0,0,W,H);g.globalAlpha=1;
    const [x,y]=cur,fl=1+.05*Math.sin(t/90)+.03*Math.sin(t/37),r=R*fl*(.8+.2*Math.max(0,left/total));
    lg.globalCompositeOperation='source-over';lg.clearRect(0,0,W,H);const m=lg.createRadialGradient(x,y,4,x,y,r*1.5);m.addColorStop(0,'rgba(0,0,0,1)');m.addColorStop(.55,'rgba(0,0,0,.85)');m.addColorStop(1,'rgba(0,0,0,0)');lg.fillStyle=m;lg.fillRect(0,0,W,H);lg.globalCompositeOperation='source-in';lg.drawImage(neg,0,0,W,H);g.drawImage(lit,0,0,W,H);
    g.globalCompositeOperation='lighter';const h=g.createRadialGradient(x,y,1,x,y,r);h.addColorStop(0,'rgba(255,190,90,.34)');h.addColorStop(1,'rgba(255,120,30,0)');g.fillStyle=h;g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over';
    // ของที่เจอแล้วกลายเป็นภาพจริง
    for(let i=0;i<n;i++){const [a,b,q]=TG[i];g.save();g.beginPath();g.arc(a,b,q,0,7);g.clip();g.drawImage(pos,0,0,W,H);g.restore();g.strokeStyle='#8ad8b0';g.lineWidth=2;g.beginPath();g.arc(a,b,q,0,7);g.stroke()}
    burns.forEach(b=>{const q=g.createRadialGradient(b[0],b[1],2,b[0],b[1],20);q.addColorStop(0,'#050302');q.addColorStop(.6,'rgba(30,12,4,.95)');q.addColorStop(.85,'rgba(255,120,40,.35)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.beginPath();g.arc(b[0],b[1],20,0,7);g.fill()});
    if(hot&&!CALM){if(held>60&&n<TG.length){g.strokeStyle='#8ad8b0';g.lineWidth=4;g.beginPath();g.arc(x,y,26,-1.57,-1.57+6.28*Math.min(1,held/HOLD));g.stroke()}else if(stay>HOT*.35){g.strokeStyle='#ff7a4a';g.lineWidth=4;g.beginPath();g.arc(x,y,26,-1.57,-1.57+6.28*Math.min(1,stay/HOT));g.stroke()}}
    if(!hot&&!CALM&&!n&&t%1600<1000){g.strokeStyle='rgba(255,220,160,.8)';g.setLineDash([5,4]);g.lineWidth=2;g.beginPath();g.arc(x,y,24,0,7);g.stroke();g.setLineDash([])}}
  function ui(){el.querySelector('.mgt').innerHTML=timerBar(left,total,(CALM?'เทียนเหลือ '+Math.max(0,Math.ceil(left/total*steps))+' ครั้ง':'แถบบนคือเทียนที่เหลือ')+' · เจอแล้ว '+n+' จาก '+TG.length+' · ไหม้ไป '+burns.length+' จาก '+MISS);el.querySelector('.mgfind').textContent=n<TG.length?'หา: '+TG[n][3]:'ครบแล้ว';el.querySelector('.mgmsg').textContent=msg;el.querySelector('.mgdg').style.display=CALM?'grid':'none'}
  function got(){msg='เจอ'+TG[n][3]+(n+1<TG.length?' ต่อไปหา'+TG[n+1][3]:'');n++;held=0;stay=0;env.sfx('click')}
  function burn(){burns.push([cur[0],cur[1]]);stay=0;held=0;msg='แช่นานไป ไหม้เป็นรู ขยับมือเรื่อย ๆ ตรงที่ไม่ใช่';env.sfx('bad')}
  function check(){if(c.over)return;if(n>=TG.length){draw();ui();return c.end('win')}if(burns.length>=MISS||left<=0){left=Math.max(0,left);draw();ui();return c.end('fail')}}
  // หนึ่งจังหวะ: ส่องโดนของที่กำลังหา = วงเขียวเดิน · อยู่ที่อื่นนิ่ง ๆ = วงแดงเดิน
  function shine(dt){if(near(cur[0],cur[1])){held+=dt;stay=0;if(held>=HOLD)got()}else{held=Math.max(0,held-dt*2);if(Math.hypot(cur[0]-anchor[0],cur[1]-anchor[1])>16){anchor=cur.slice();stay=0}else stay+=dt;if(stay>=HOT)burn()}}
  const at=e=>{const b=cv.getBoundingClientRect();return[Math.max(0,Math.min(W,(e.clientX-b.left)/b.width*W)),Math.max(0,Math.min(H,(e.clientY-b.top)/b.height*H))]};
  cv.addEventListener('pointerdown',e=>{if(CALM||c.over)return;if(e.cancelable)e.preventDefault();cur=at(e);anchor=cur.slice();stay=0;hot=1;env.sfx('click');try{cv.setPointerCapture(e.pointerId)}catch(_){}});cv.addEventListener('pointermove',e=>{if(!hot||CALM)return;if(e.cancelable)e.preventDefault();cur=at(e)});['pointerup','pointercancel','lostpointercapture'].forEach(k=>cv.addEventListener(k,()=>{hot=null;held=0;stay=0}));
  c.act=m=>{if(c.over)return;if(m==='calm'){calmFlip(el);hot=null;held=stay=0;msg=CALM?'แตะช่องที่คิดว่ามีของที่กำลังหา':'';draw();return ui()}const q=/^d(\d+)$/.exec(m);if(!q||!CALM||n>=TG.length)return;const i=+q[1],cw=W/COL,ch=H/ROW;cur=[(i%COL+.5)*cw,((i/COL|0)+.5)*ch];left-=total/steps;used++;const T=TG[n],dx=Math.max(0,Math.abs(T[0]-cur[0])-cw/2),dy=Math.max(0,Math.abs(T[1]-cur[1])-ch/2);if(Math.hypot(dx,dy)<T[2]*.45)got();else{msg='ช่องนี้ไม่มี'+T[3];env.sfx('click')}draw();ui();check()};
  let k=0;c.loop(dt=>{t+=dt;if(hot&&!CALM){left-=dt;shine(dt)}if(++k%6===0)ui();if(hot||k%2===0)draw();if(hot&&!CALM)check()});draw();ui();
  c.state=()=>({type:'film',obj:cf.obj||'hall',n,of:TG.length,burns:burns.length,used,left:Math.round(left),calm:CALM,over:c.over});
  // ตัวช่วยทดสอบ: เลื่อนไปส่องทีละชิ้นตามลำดับจริง
  c.solve=stayOn=>{let z=0;while(!c.over&&z++<400){cur=[TG[n][0],TG[n][1]];left-=50;shine(50);check()}if(!c.over)c.end('win');if(!stayOn)c.ok()};c.fail=stayOn=>{if(!c.over)c.end('fail');if(!stayOn)c.ok()};c.film={shine,at:(x,y)=>{cur=[x,y]},tg:TG};return c}

// ---------- ถือเทียนหาลม ----------
// cfg: {bg:'wood'|'brick'|'tape', n:จำนวนรอย, air:วินาที, gain:วินาทีที่ได้คืนต่อรอย, words:[ข้อความตอนเปิดแต่ละรอย]} เปลวเอนเข้าหารอยรั่วที่ใกล้ที่สุด ลากเร็วไปเปลวดับ
function draft(el,sp,env){const L=sp.lvl,cf=sp.cfg||{},W=320,H=224,COL=5,ROW=4,N=cf.n||3,total=((cf.air||32)-2.5*L)*1000,GAIN=(cf.gain==null?3:cf.gain)*1000,HOLD=850,NEAR=24,FAST=.62,DARK=900;
  let left=total,hot=null,cur=[160,120],got=[],held=0,out=0,outs=0,msg='',t=0,used=0,vel=0,last=[160,120],lean=0;const c=base(el,sp,env),steps=N*5+3-L,R=env.rand||Math.random;
  // วางรอยรั่วคนละช่อง ไม่ติดกันและไม่อยู่กลางจอที่เทียนเริ่ม
  const cells=shuffle([...Array(COL*ROW).keys()].filter(i=>i!==7&&i!==12),R),LK=[];for(const i of cells){const x=(i%COL+.5)*W/COL+(R()-.5)*18,y=((i/COL|0)+.5)*H/ROW+(R()-.5)*14;if(LK.every(q=>Math.hypot(q[0]-x,q[1]-y)>92))LK.push([x,y]);if(LK.length>=N)break}
  for(const i of cells){if(LK.length>=N)break;const x=(i%COL+.5)*W/COL,y=((i/COL|0)+.5)*H/ROW;if(LK.every(q=>Math.hypot(q[0]-x,q[1]-y)>50))LK.push([x,y])}
  shell(el,sp,`${calmBtn()}<div class="mgt"></div><div style="position:relative"><canvas class="mgcv" aria-label="ผนังมืดกับเปลวเทียน" style="touch-action:none;cursor:crosshair"></canvas><div class="mgdg" style="position:absolute;inset:0;display:none;grid-template-columns:repeat(${COL},1fr);grid-template-rows:repeat(${ROW},1fr)">${[...Array(COL*ROW)].map((_,i)=>`<button data-m="d${i}" aria-label="ช่อง ${i%COL+1} แถว ${(i/COL|0)+1}" style="min-height:44px;margin:0;padding:0;background:transparent;border:1px solid rgba(255,220,170,.28);border-radius:0"></button>`).join('')}</div></div><p class="mgmsg" aria-live="polite" style="min-height:3em"></p>`);
  const cv=el.querySelector('.mgcv'),g=hidpi(cv,W,H),wall=document.createElement('canvas');wall.width=W*2;wall.height=H*2;const w=wall.getContext('2d');w.scale(2,2);
  (()=>{const rr=(()=>{let a=7;return()=>(a=(a*16807)%2147483647)/2147483647})(),kd=cf.bg||'wood';
    if(kd==='brick'){w.fillStyle='#b0a898';w.fillRect(0,0,W,H);for(let j=0;j<15;j++)for(let i=-1;i<9;i++){const x=i*42+(j%2)*21,y=j*16,v=rr();w.fillStyle=`hsl(${14+v*8},${38+v*14}%,${31+v*13}%)`;w.fillRect(x+1.5,y+1.5,39,13);w.fillStyle='rgba(0,0,0,.18)';w.fillRect(x+1.5,y+12,39,2.5);if(v>.6){w.fillStyle='rgba(255,220,190,.10)';w.fillRect(x+5+v*12,y+3,12,3)}}}
    else{for(let i=0;i<13;i++){const v=rr();w.fillStyle=`hsl(${24+v*6},${36+v*12}%,${kd==='tape'?46+v*9:27+v*9}%)`;w.fillRect(i*25,0,25,H);w.fillStyle='rgba(0,0,0,.42)';w.fillRect(i*25+23.4,0,1.6,H);w.strokeStyle='rgba(0,0,0,.13)';w.lineWidth=1;for(let k=0;k<5;k++){const x=i*25+3+k*4.2;w.beginPath();w.moveTo(x,0);w.bezierCurveTo(x+rr()*5-2,H*.3,x+rr()*5-2,H*.7,x,H);w.stroke()}if(v>.72){w.fillStyle='rgba(0,0,0,.28)';w.beginPath();w.ellipse(i*25+12,30+rr()*160,4,7,0,0,7);w.fill()}}
      if(kd==='tape'){w.fillStyle='#8d9088';w.fillRect(48,36,224,152);w.fillStyle='#0b0c0d';for(let i=0;i<11;i++)w.fillRect(56,44+i*13,208,6);w.fillStyle='#7a1f30';w.fillRect(38,26,244,20);w.fillRect(38,178,244,20);w.fillRect(38,26,20,172);w.fillRect(262,26,20,172);for(let i=0;i<9;i+=1){w.fillStyle=i%2?'#74202f':'#80243a';w.fillRect(56,46+i*15,208,13.5)}w.fillStyle='rgba(255,220,220,.10)';w.fillRect(38,28,244,2);w.fillRect(38,180,244,2)}
      else{w.fillStyle='rgba(20,10,4,.55)';w.fillRect(0,0,W,9);w.fillRect(0,H-9,W,9);w.fillRect(157,0,5,H)}}})();
  const [lit,lg]=(()=>{const q=document.createElement('canvas');q.width=W*2;q.height=H*2;const x=q.getContext('2d');x.scale(2,2);return [q,x]})();
  const nearest=()=>{let b=null,d=1e9;LK.forEach((q,i)=>{if(got.includes(i))return;const e=Math.hypot(q[0]-cur[0],q[1]-cur[1]);if(e<d){d=e;b=i}});return [b,d]};
  const pull=d=>Math.max(0,Math.min(1,1.12-d/185));
  function draw(){const [i,d]=nearest(),dead=out>0,air=Math.max(0,left/total),x=cur[0],y=cur[1],fl=1+.05*Math.sin(t/80)+.03*Math.sin(t/33);
    g.fillStyle='#060407';g.fillRect(0,0,W,H);g.globalAlpha=.10;g.drawImage(wall,0,0,W,H);g.globalAlpha=1;
    const r=(dead?14:62*fl*(.72+.28*air));lg.globalCompositeOperation='source-over';lg.clearRect(0,0,W,H);const m=lg.createRadialGradient(x,y-14,3,x,y-14,r*1.6);m.addColorStop(0,'rgba(0,0,0,1)');m.addColorStop(.5,'rgba(0,0,0,.8)');m.addColorStop(1,'rgba(0,0,0,0)');lg.fillStyle=m;lg.fillRect(0,0,W,H);lg.globalCompositeOperation='source-in';lg.drawImage(wall,0,0,W,H);g.drawImage(lit,0,0,W,H);
    got.forEach(k=>{const [a,b]=LK[k],q=g.createRadialGradient(a,b,1,a,b,34);q.addColorStop(0,'rgba(225,240,255,.95)');q.addColorStop(.25,'rgba(170,205,255,.5)');q.addColorStop(1,'rgba(120,160,255,0)');g.fillStyle=q;g.fillRect(a-34,b-34,68,68);g.strokeStyle='#e8f4ff';g.lineWidth=2.4;g.beginPath();g.moveTo(a-12,b-4);g.lineTo(a-3,b+3);g.lineTo(a+4,b-3);g.lineTo(a+13,b+4);g.stroke();
      g.strokeStyle='rgba(200,225,255,.45)';g.lineWidth=1.2;for(let z=0;z<3;z++){const u=((t/900+z/3)%1);g.globalAlpha=1-u;g.beginPath();g.moveTo(a+u*30,b-6+z*6);g.quadraticCurveTo(a+u*30+9,b-10+z*6,a+u*30+18,b-6+z*6);g.stroke()}g.globalAlpha=1});
    g.globalCompositeOperation='lighter';if(!dead){const h=g.createRadialGradient(x,y-14,1,x,y-14,r);h.addColorStop(0,'rgba(255,190,90,.36)');h.addColorStop(1,'rgba(255,120,30,0)');g.fillStyle=h;g.fillRect(0,0,W,H)}g.globalCompositeOperation='source-over';
    // เทียนกับเปลวที่เอน
    g.fillStyle='#efe2c4';g.fillRect(x-4,y-2,8,22);g.fillStyle='#d8c8a4';g.fillRect(x+1.5,y-2,2.5,22);g.strokeStyle='#241812';g.lineWidth=1.6;g.beginPath();g.moveTo(x,y-2);g.lineTo(x,y-7);g.stroke();
    if(dead){g.fillStyle='#ff6a3a';g.beginPath();g.arc(x,y-8,1.8,0,7);g.fill();g.strokeStyle='rgba(200,200,205,.5)';g.lineWidth=1.4;g.beginPath();g.moveTo(x,y-10);g.bezierCurveTo(x+6*Math.sin(t/200),y-24,x-6*Math.sin(t/240),y-36,x+3,y-50);g.stroke()}
    else{let ax=0,ay=0;if(i!=null&&d>1){const p=pull(d);ax=(LK[i][0]-x)/d*p;ay=(LK[i][1]-y)/d*p}const jit=.05*Math.sin(t/60),len=(20+3*Math.sin(t/70))*(.62+.38*air),tx=x+(ax*1.25+jit)*len,ty=y-8-len*(1-.55*Math.hypot(ax,ay))+ay*len*.95;
      for(const [k,cl] of[[1,'rgba(255,140,40,.92)'],[.66,'rgba(255,214,110,.96)'],[.34,'#fff6dc']]){const u=x+(tx-x)*k,v=y-7+(ty-y+7)*k,wd=6.4*k*(.7+.3*air);g.fillStyle=cl;g.beginPath();g.moveTo(u,v);g.quadraticCurveTo(x+wd+(u-x)*.35,y-7+(v-y+7)*.35,x,y-5);g.quadraticCurveTo(x-wd+(u-x)*.35,y-7+(v-y+7)*.35,u,v);g.fill()}}
    if(hot&&!CALM&&held>60){g.strokeStyle='#8ad8b0';g.lineWidth=4;g.beginPath();g.arc(x,y-12,30,-1.57,-1.57+6.28*Math.min(1,held/HOLD));g.stroke()}
    if(!hot&&!CALM&&!got.length&&t%1600<1000){g.strokeStyle='rgba(255,220,160,.8)';g.setLineDash([5,4]);g.lineWidth=2;g.beginPath();g.arc(x,y-6,30,0,7);g.stroke();g.setLineDash([])}
    if(air<.34&&!CALM){g.fillStyle=`rgba(30,6,8,${(.34-air)*1.5})`;g.fillRect(0,0,W,H)}}
  function ui(){el.querySelector('.mgt').innerHTML=timerBar(left,total,(CALM?'อากาศเหลือ '+Math.max(0,Math.ceil(left/total*steps))+' ครั้ง':'แถบบนคืออากาศที่เหลือ')+' · เจอรอยลมแล้ว '+got.length+' จาก '+N);el.querySelector('.mgmsg').textContent=msg;el.querySelector('.mgdg').style.display=CALM?'grid':'none'}
  function open(i){got.push(i);held=0;left=Math.min(total,left+GAIN);msg=(cf.words&&cf.words[got.length-1])||'ลมเย็นลอดเข้ามาหนึ่งเส้น';env.sfx('click')}
  function snuff(){if(out>0)return;out=DARK;outs++;held=0;msg='ลากเร็วไป เปลวดับ รอให้ไส้ติดใหม่';env.sfx('bad')}
  function check(){if(c.over)return;if(got.length>=N){draw();ui();return c.end('win')}if(left<=0){left=0;draw();ui();return c.end('fail')}}
  function step(dt){vel=vel*.7+.3*Math.hypot(cur[0]-last[0],cur[1]-last[1])/Math.max(1,dt);last=cur.slice();if(out>0){out-=dt;return}if(vel>FAST)return snuff();const [i,d]=nearest();if(i!=null&&d<NEAR){held+=dt;if(held>=HOLD)open(i)}else held=Math.max(0,held-dt*2)}
  // เทียนอยู่เหนือปลายนิ้ว จะได้ไม่ถูกนิ้วบัง
  const at=e=>{const b=cv.getBoundingClientRect(),up=e.pointerType==='touch'?26:0;return[Math.max(0,Math.min(W,(e.clientX-b.left)/b.width*W)),Math.max(0,Math.min(H,(e.clientY-b.top)/b.height*H-up))]};
  cv.addEventListener('pointerdown',e=>{if(CALM||c.over)return;if(e.cancelable)e.preventDefault();cur=at(e);last=cur.slice();vel=0;hot=1;env.sfx('click');try{cv.setPointerCapture(e.pointerId)}catch(_){}});cv.addEventListener('pointermove',e=>{if(!hot||CALM)return;if(e.cancelable)e.preventDefault();cur=at(e)});['pointerup','pointercancel','lostpointercapture'].forEach(k=>cv.addEventListener(k,()=>{hot=null;held=0}));
  const DIR=(i,d)=>{const dx=LK[i][0]-cur[0],dy=LK[i][1]-cur[1],h=Math.abs(dx)<20?'':dx>0?'ขวา':'ซ้าย',v=Math.abs(dy)<18?'':dy>0?'ล่าง':'บน';return 'เปลวเอนไปทาง'+(h||v?h+v:'นี้เอง')+(d<75?' แรงมาก':d<130?' แรง':' เบา ๆ')};
  c.act=m=>{if(c.over)return;if(m==='calm'){calmFlip(el);hot=null;held=0;out=0;msg=CALM?'แตะช่องไหนก็ได้เพื่อยกเทียนไปตรงนั้น แล้วดูว่าเปลวเอนไปทางไหน':'';draw();return ui()}const q=/^d(\d+)$/.exec(m);if(!q||!CALM||got.length>=N)return;const i=+q[1],cw=W/COL,ch=H/ROW;cur=[(i%COL+.5)*cw,((i/COL|0)+.5)*ch];last=cur.slice();left-=total/steps;used++;
    const k=LK.findIndex((z,j)=>!got.includes(j)&&Math.abs(z[0]-cur[0])<=cw/2+.5&&Math.abs(z[1]-cur[1])<=ch/2+.5);if(k>=0)open(k);else{const [b,d]=nearest();msg=DIR(b,d);env.sfx('click')}draw();ui();check()};
  let k=0;c.loop(dt=>{t+=dt;if((hot||got.length||cf.rush)&&!CALM)left-=dt;if(hot&&!CALM)step(dt);if(++k%6===0)ui();if(hot||k%2===0)draw();if(!CALM)check()});draw();ui();
  c.state=()=>({type:'draft',bg:cf.bg||'wood',n:got.length,of:N,outs,used,left:Math.round(left),calm:CALM,over:c.over});
  c.solve=stayOn=>{let z=0;while(!c.over&&z++<400){const [i]=nearest();if(i==null)break;cur=LK[i].slice();last=cur.slice();vel=0;out=0;left-=50;step(50);check()}if(!c.over)c.end('win');if(!stayOn)c.ok()};c.fail=stayOn=>{if(!c.over)c.end('fail');if(!stayOn)c.ok()};c.draft={at:(x,y)=>{cur=[x,y];last=[x,y]},step,leaks:LK,snuff};return c}

// ---------- q) เรียงพิมพ์: ตัวตะกั่วกลับซ้ายขวา หยิบทีละตัวจากถาดให้ได้คำก่อนหมึกแห้ง ----------
// cfg {words:['คำ',...], time วินาที, miss ผิดได้กี่ครั้ง} · ช่องแต่ละช่องมีรอยหมึกจางส่วนล่างของตัวนั้น · แบบไม่จับเวลา: จำกัดแค่จำนวนครั้งที่ผิด
const LOOK={'น':'มฉบ','ม':'นฆบ','ว':'อจง','ย':'ผบพ','บ':'ษปน','อ':'ฮวถ','ใ':'ไโเ','แ':'เโไ','๖':'๒๓๕','๓':'๗๔๖','ก':'ถภฤ','ร':'ธฐว','ผ':'พยฝ'};
function type(el,sp,env){const L=sp.lvl,cf=sp.cfg||{},R=rng(sp.seed),total=((cf.time||70)-7*L)*1000,MAX=Math.max(3,(cf.miss||6)-L),SEE=50-9*L;
  const segs=s=>window.Intl&&Intl.Segmenter?[...new Intl.Segmenter('th',{granularity:'grapheme'}).segment(s)].map(x=>x.segment):s.match(/[\s\S][\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]*/g);
  const W=(cf.words||['พิมพ์']).map(t=>{const a=segs(t).filter(x=>x.trim()),d=[];a.forEach(ch=>{const m=ch.slice(1),pool=(LOOK[ch[0]]||'กรง').split('');shuffle(pool,R);for(const p of pool){const q=p+m;if(!a.includes(q)&&!d.includes(q)){d.push(q);break}}});
    shuffle(d,R);const want=Math.max(3,Math.min(d.length,10+L*2-a.length));return{t,a,tray:shuffle(a.concat(d.slice(0,want)),R)}});
  let w=0,n=0,used=[],miss=0,left=total,msg='',flash=-1,done=[],lock=0;const c=base(el,sp,env);
  const LEAD='min-height:52px;min-width:44px;margin:0;padding:0;border:1px solid #1c2024;border-radius:4px;background:linear-gradient(150deg,#c4c9ce,#858c93 45%,#5d646b);box-shadow:inset 0 2px 0 rgba(255,255,255,.55),inset 0 -4px 0 rgba(0,0,0,.35),0 3px 5px rgba(0,0,0,.5);color:#14171a;font-size:27px;line-height:1.5;font-weight:600;display:grid;place-items:center;cursor:pointer';
  const flip='<span style="display:block;transform:scaleX(-1);text-shadow:0 1px 0 rgba(255,255,255,.4)">';
  shell(el,sp,`${calmBtn()}<div class="mgt"></div><div class="mgpr" style="background:linear-gradient(#efe6d2,#ddd0b4);color:#17120c;border-radius:4px;padding:10px 12px;min-height:58px;font-size:22px;font-weight:600;line-height:1.6;box-shadow:inset 0 0 22px rgba(90,60,20,.35)" aria-label="กระดาษที่พิมพ์ออกมา"></div>
   <div class="mgst" style="margin:10px 0;padding:9px 8px 12px;border-radius:5px;background:linear-gradient(#6b6258,#3a332c);border:1px solid #17130f;box-shadow:inset 0 3px 0 rgba(255,255,255,.16),0 4px 10px rgba(0,0,0,.5);display:flex;gap:3px;flex-wrap:wrap;justify-content:center" aria-label="แท่นเรียง"></div>
   <div class="mgtr" style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px;padding:9px;border-radius:5px;background:repeating-linear-gradient(90deg,#4b2f1b 0 18%,#432917 18% 20%);border:3px solid #2b190d"></div><p class="mgmsg" aria-live="polite" style="min-height:3em"></p>`);
  const $=q=>el.querySelector(q);
  function ui(){const q=W[Math.min(w,W.length-1)],s=Math.max(0,Math.ceil(left/1000/TS()));$('.mgt').innerHTML=timerBar(CALM?MAX-miss:left,CALM?MAX:total,'คำที่ '+Math.min(w+1,W.length)+' จาก '+W.length+' · ผิดได้อีก '+Math.max(0,MAX-miss)+' ครั้ง'+(CALM?'':' · เหลือ '+s+' วินาที'));$('.mgmsg').textContent=msg}
  function paint(){const q=W[Math.min(w,W.length-1)],fin=w>=W.length;
    $('.mgpr').innerHTML=done.map(x=>`<span style="margin-right:12px">${esc(x)}</span>`).join('')||'<span style="opacity:.45;font-size:14px;font-weight:400">ยังไม่มีอะไรบนกระดาษ</span>';
    $('.mgst').innerHTML=q.a.map((ch,i)=>{const on=fin||i<n;return on?`<span style="${LEAD};min-width:34px;min-height:46px;font-size:23px;cursor:default">${flip}${esc(ch)}</span></span>`:`<span aria-label="ช่องที่ ${i+1}" style="min-width:34px;min-height:46px;display:grid;place-items:center;font-size:23px;line-height:1.5;font-weight:600;border-radius:4px;background:#1b1713;border:1px solid ${i===n?'#f0c46a':'#3f372e'};color:#d8c9a4"><span style="display:block;opacity:${i===n?.8:.42};clip-path:inset(${100-SEE}% 0 0 0)">${esc(ch)}</span></span>`}).join('');
    $('.mgtr').innerHTML=q.tray.map((ch,i)=>`<button data-m="t" data-i="${i}" aria-label="ตัวตะกั่ว ${esc(ch)}" ${used.includes(i)||fin?'disabled':''} style="${LEAD};${used.includes(i)?'opacity:.16;':''}${flash===i?'outline:3px solid #ff7a5c;':''}">${flip}${esc(ch)}</span></button>`).join('')}
  function finWord(){done.push(W[w].t);env.sfx('paper');lock=1;msg='กลิ้งหมึก วางกระดาษ ยกขึ้น';paint();ui();
    const go=()=>{if(c.over)return;w++;n=0;used=[];flash=-1;lock=0;msg='';if(w>=W.length){w=W.length;paint();return c.end('win')}paint();ui()};if(c.fast)go();else setTimeout(go,650*TS()+50)}
  c.act=(m,b)=>{if(c.over)return;if(m==='calm'){calmFlip(el);msg=CALM?'ไม่จับเวลา นับแค่ครั้งที่หยิบผิด':'';return ui()}if(m!=='t'||lock)return;const q=W[w],i=+b.dataset.i;if(!q||used.includes(i))return;
    if(q.tray[i]===q.a[n]){used.push(i);n++;flash=-1;msg='';env.sfx('click');if(n>=q.a.length)return finWord()}
    else{miss++;flash=i;left-=CALM?0:2500;env.sfx('knock');msg='ตัวนี้พิมพ์ออกมาเป็น “'+q.tray[i]+'” ดูรอยหมึกในช่องที่สว่างอยู่';if(miss>=MAX){paint();ui();return c.end('fail')}}
    paint();ui()};
  let k=0;c.loop(dt=>{if(!CALM&&!lock){left-=dt;if(left<=0){left=0;ui();return c.end('fail')}}if(++k%10===0)ui()});paint();ui();
  c.state=()=>({type:'type',w,n,of:W.length,miss,left:Math.round(left),tray:W[Math.min(w,W.length-1)].tray.join('|'),used:used.length,next:w<W.length&&!lock?W[w].tray.findIndex((x,i)=>x===W[w].a[n]&&!used.includes(i)):-1,calm:CALM,over:c.over});
  c.solve=stay=>{c.fast=1;let z=0;while(!c.over&&z++<200){if(lock){w++;n=0;used=[];lock=0;if(w>=W.length){w=W.length;c.end('win')}continue}const i=c.state().next;c.act('t',{dataset:{i}})}if(!stay)c.ok()};c.fail=stay=>{if(!c.over)c.end('fail');if(!stay)c.ok()};return c}

// ---------- ร) สายที่พันกัน: ดึงได้เฉพาะเส้นที่ไม่มีเส้นอื่นพาดทับ จนถึงเส้นที่ผูกด้ายดำ ----------
// cfg {n จำนวนเส้น, time วินาที, miss ดึงผิดได้กี่ครั้ง} · เส้นมีลำดับชั้นเดียวทั้งก้อน จึงแก้ได้เสมอ · เส้นที่ต้องการอยู่ลึกและมีเส้นทับอย่างน้อยสามเส้น · แบบไม่จับเวลา: นับแค่ครั้งที่ดึงผิด
const WCOL=[['#e0604a','แดง'],['#4f9ad8','ฟ้า'],['#e8bd48','เหลือง'],['#58b07a','เขียว'],['#b98ad8','ม่วง'],['#e88a3c','ส้ม'],['#6fd0c8','เขียวน้ำทะเล'],['#e59ab4','ชมพู'],['#a8794c','น้ำตาล'],['#8f9fb4','เทาฟ้า'],['#c8d86a','เขียวอ่อน']];
function wire(el,sp,env){const L=sp.lvl,cf=sp.cfg||{},R=rng(sp.seed),N=Math.min(12,(cf.n||9)+L),W=320,H=300,total=((cf.time||75)-7*L)*1000,MAX=Math.max(2,(cf.miss||3)-(L>1?1:0)),SEG=44,TOP=20,BOT=H-22;
  const sl=i=>22+i*(W-44)/(N-1);let ws,xs,z=0;
  // เส้นที่ i: จากช่องบนไปช่องล่าง แกว่งสองจังหวะ ลำดับชั้น = เลขดัชนี (มากอยู่บน) เส้น 0 คือเส้นที่ผูกด้ายดำ
  const mk=()=>{const a=shuffle([...Array(N).keys()],R),b=shuffle([...Array(N).keys()],R);ws=a.map((q,i)=>{const x0=sl(q),x1=sl(b[i]),w1=(R()-.5)*150,w2=(R()-.5)*150,p=[];for(let k=0;k<=SEG;k++){const t=k/SEG,e=t*t*(3-2*t),x=x0+(x1-x0)*e+Math.sin(t*Math.PI)*Math.sin(t*Math.PI)*(w1*Math.sin(t*6.28)+w2*(1-t)*.7);p.push([Math.max(9,Math.min(W-9,x)),TOP+(BOT-TOP)*t])}return p});
    xs=[];for(let i=0;i<N;i++)for(let j=i+1;j<N;j++)for(let k=0;k<SEG;k++){const d0=ws[i][k][0]-ws[j][k][0],d1=ws[i][k+1][0]-ws[j][k+1][0];if(d0*d1<0){const u=d0/(d0-d1);xs.push({lo:i,hi:j,k,x:ws[i][k][0]+(ws[i][k+1][0]-ws[i][k][0])*u,y:ws[i][k][1]+(ws[i][k+1][1]-ws[i][k][1])*u})}}};
  const need=()=>{const st=new Set([0]),q=[0];while(q.length){const a=q.pop();xs.forEach(c=>{if(c.lo===a&&!st.has(c.hi)){st.add(c.hi);q.push(c.hi)}})}return st.size-1},near=()=>xs.some((a,i)=>xs.some((b,j)=>j>i&&Math.hypot(a.x-b.x,a.y-b.y)<11));
  let best=null;do{mk();const d=new Set(xs.filter(c=>c.lo===0).map(c=>c.hi)).size,n=need(),sc=(d>=3?0:9)+(n>=Math.min(6,N-3)?0:6)+(near()?1:0)+(xs.length>30?2:0);if(!best||sc<best.sc)best={sc,ws,xs};if(!sc)break}while(++z<160);ws=best.ws;xs=best.xs;
  // สีสลับทุกครั้ง เส้นที่ต้องการไม่ใช่สีเดียวกันทุกรอบ
  const col=shuffle(WCOL.slice(),R).slice(0,N);while(col.length<N)col.push(WCOL[0]);
  let gone=[],sel=-1,miss=0,left=total,msg='',bad=null,flash=0,pull=null,t=0;const c=base(el,sp,env);
  shell(el,sp,`${calmBtn()}<div class="mgt"></div><canvas class="mgcv" aria-label="ก้อนสายโทรศัพท์ แตะที่เส้นเพื่อเลือก" style="touch-action:manipulation"></canvas><p class="mgmsg" aria-live="polite" style="min-height:3em"></p><div class="mgmarks"><button class="act" data-m="nx">เลือกเส้นถัดไป<small>หรือแตะที่เส้น</small></button><button class="act primary" data-m="pull">ดึงเส้นนี้<small>ผิดเสียโอกาส</small></button></div>`);
  const cv=el.querySelector('.mgcv'),g=hidpi(cv,W,H),bp=el.querySelector('[data-m=pull]');
  const over=i=>xs.filter(q=>q.lo===i&&!gone.includes(q.hi)),free=i=>!gone.includes(i)&&!over(i).length;
  const path=(p,a,b)=>{g.beginPath();for(let k=a;k<=b;k++)g[k===a?'moveTo':'lineTo'](p[k][0],p[k][1])};
  function strand(i,a,b,gap){const p=ws[i],on=i===sel;g.lineCap=gap?'butt':'round';g.lineJoin='round';if(gap){path(p,a,b);g.strokeStyle='#0b0f12';g.lineWidth=13;g.stroke()}path(p,a,b);g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=8.5;g.stroke();path(p,a,b);g.strokeStyle=col[i][0];g.lineWidth=6.2;g.stroke();g.save();g.translate(-1.3,-.6);path(p,a,b);g.strokeStyle='rgba(255,255,255,.38)';g.lineWidth=1.5;g.stroke();g.restore();if(on){path(p,a,b);g.strokeStyle='rgba(255,255,255,.95)';g.lineWidth=2;g.setLineDash([5,6]);g.lineDashOffset=-t/60;g.stroke();g.setLineDash([])}}
  function draw(){const G=g.createLinearGradient(0,0,0,H);G.addColorStop(0,'#1d262b');G.addColorStop(1,'#0c1114');g.fillStyle=G;g.fillRect(0,0,W,H);g.fillStyle='rgba(255,255,255,.03)';for(let y=34;y<H-30;y+=22)g.fillRect(0,y,W,1);
    [0,H-20].forEach(y=>{g.fillStyle='#39454c';g.fillRect(0,y,W,20);g.fillStyle='#4d5b63';g.fillRect(0,y,W,2);for(let i=0;i<N;i++){g.fillStyle='#0a0d0f';g.beginPath();g.arc(sl(i),y+10,5.5,0,7);g.fill();g.fillStyle=Math.sin(t/300+i*2)>-.6?'#7af08a':'#24502c';g.fillRect(sl(i)+7,y+4,2.4,2.4)}});
    for(let i=0;i<N;i++)if(!gone.includes(i)&&!(pull&&pull.i===i))strand(i,0,SEG);
    // วาดจุดไขว้ใหม่ทุกจุด: เส้นบนมีขอบดำคั่น เห็นชัดว่าใครพาดใคร
    xs.slice().sort((a,b)=>a.hi-b.hi).forEach(q=>{if(gone.includes(q.hi)||gone.includes(q.lo)||pull&&(pull.i===q.hi||pull.i===q.lo))return;strand(q.hi,Math.max(0,q.k-1),Math.min(SEG,q.k+2),1)});
    if(!gone.includes(0)){const p=ws[0];[4,5,SEG-5,SEG-4].forEach(k=>{g.fillStyle='#050505';g.beginPath();g.ellipse(p[k][0],p[k][1],6,3.4,0,0,7);g.fill()});g.strokeStyle='#050505';g.lineWidth=1.6;g.beginPath();g.moveTo(p[5][0]+4,p[5][1]);g.quadraticCurveTo(p[5][0]+15,p[5][1]+3,p[5][0]+12,p[5][1]+15);g.stroke();g.strokeStyle='#ffe9b0';g.lineWidth=1;g.beginPath();g.arc(p[4][0],p[4][1]+3,11,0,7);g.stroke()}
    if(pull){const k=1-pull.t/320;g.save();g.globalAlpha=Math.max(0,1-k);g.translate(0,-k*90);strand(pull.i,0,SEG);g.restore()}
    if(bad&&flash>0){g.strokeStyle='rgba(255,110,90,'+Math.min(1,flash/500)+')';g.lineWidth=3;bad.forEach(q=>{g.beginPath();g.arc(q.x,q.y,14+Math.sin(t/90)*2,0,7);g.stroke()})}}
  function ui(){const s=Math.max(0,Math.ceil(left/1000/TS()));el.querySelector('.mgt').innerHTML=timerBar(CALM?MAX-miss:left,CALM?MAX:total,'ดึงออกแล้ว '+gone.length+' เส้น · ผิดได้อีก '+Math.max(0,MAX-miss)+' ครั้ง'+(CALM?'':' · เหลือ '+s+' วินาที'));el.querySelector('.mgmsg').textContent=msg||(sel<0?'แตะที่เส้นหนึ่งเพื่อไล่ดูว่ามันลอดใต้ใครบ้าง':'เลือกเส้นสี'+col[sel][1]+(sel===0?' เส้นที่ผูกด้ายดำ':''));bp.disabled=sel<0}
  function tug(){if(sel<0||gone.includes(sel))return;const i=sel,o=over(i);if(o.length){miss++;bad=o;flash=1600;left-=CALM?0:3000;env.sfx('bad');msg='เส้นสี'+col[i][1]+'ยังถูกเส้นสี'+col[o[0].hi][1]+'พาดทับอยู่';if(miss>=MAX){draw();ui();return c.end('fail')}}
    else{gone.push(i);pull={i,t:320};sel=-1;bad=null;env.sfx('click');msg=i?'เส้นสี'+col[i][1]+'หลุดออกมา':'';if(!i){draw();ui();return c.end('win')}}draw();ui()}
  cv.addEventListener('pointerdown',e=>{if(c.over)return;const b=cv.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*W,y=(e.clientY-b.top)/b.height*H;let m=[1e9,-1];ws.forEach((p,i)=>{if(gone.includes(i))return;for(let k=0;k<=SEG;k++){const d=Math.hypot(p[k][0]-x,p[k][1]-y)-(i*.02);if(d<m[0])m=[d,i]}});if(m[1]>=0&&m[0]<34){sel=m[1];msg='';draw();ui()}});
  c.act=m=>{if(c.over)return;if(m==='calm'){calmFlip(el);msg=CALM?'ไม่จับเวลา นับแค่ครั้งที่ดึงผิด':'';return ui()}if(m==='nx'){const a=[...Array(N).keys()].filter(i=>!gone.includes(i)).sort((p,q)=>ws[p][0][0]-ws[q][0][0]);sel=a[(a.indexOf(sel)+1)%a.length];msg='';draw();return ui()}if(m==='pull')return tug();const q=/^w(\d+)$/.exec(m);if(q){sel=+q[1];draw();ui()}};
  let k=0;c.loop(dt=>{t+=dt;flash=Math.max(0,flash-dt);if(pull){pull.t-=dt;if(pull.t<=0)pull=null}if(!CALM){left-=dt;if(left<=0){left=0;ui();return c.end('fail')}}if(++k%2===0)draw();if(k%10===0)ui()});draw();ui();
  c.state=()=>({type:'wire',of:N,gone:gone.slice(),sel,miss,need:need(),cross:xs.length,free:[...Array(N).keys()].filter(free),above:over(0).map(q=>q.hi),left:Math.round(left),calm:CALM,over:c.over,at:i=>ws[i][22].slice()});
  c.solve=stay=>{let q=0;while(!c.over&&q++<40){sel=free(0)?0:[...Array(N).keys()].reverse().find(free);tug()}if(!stay)c.ok()};c.fail=stay=>{if(!c.over)c.end('fail');if(!stay)c.ok()};return c}

// ---------- ทาบต้นขั้ว: ชิ้นหนึ่งกับขอบฉีกสี่แบบ เลือกขอบที่ต่อกันสนิท (cfg.mode 'hole' = ซองเจาะรูกับชื่อร้านสี่ใบ) ----------
// ตัวหลอกแต่ละรอบต่างจากของจริงน้อยลง แต่ต่างไม่ต่ำกว่า GAP พิกเซลอย่างน้อยหนึ่งจุดเสมอ (tests/s27.js ตรวจ)
function stub(el,sp,env){const R=rng(sp.seed),L=sp.lvl,cf=sp.cfg||{},hole=cf.mode==='hole',ROUNDS=cf.rounds||4,total=((cf.time||70)-7*L)*1000,MAX=Math.max(2,(cf.miss||3)-(L>=2?1:0)),W=320,H=250,TW=150,TH=86,N=15,GAP=5;
  let rd=0,sel=-1,miss=0,left=total,msg='',drop=null,bad=[],lock=0;const c=base(el,sp,env);
  // ขอบฉีก: N จุด สูงต่ำ -13..13 ตัวหลอกเปลี่ยนเป็นช่วง ๆ ให้เส้นยังดูเป็นรอยฉีกจริง
  const edge=()=>{const a=[];let y=0;for(let i=0;i<N;i++){y=Math.max(-13,Math.min(13,y*.35+(R()-.5)*24));a.push(+y.toFixed(1))}return a};
  const vary=(a,k)=>{const b=a.slice(),n=[8,5,3,2][Math.min(3,k)]-(L>=2&&k<3?1:0),amp=[13,11,9.5,8.5][Math.min(3,k)]-.6*L,at=shuffle([...Array(N-2).keys()].map(i=>i+1),R).slice(0,Math.max(1,n));at.forEach(i=>{const s=b[i]>5?-1:b[i]<-5?1:R()<.5?-1:1;b[i]=Math.max(-15,Math.min(15,+(b[i]+s*amp*(.85+R()*.3)).toFixed(1)))});return b};
  const box=()=>({x:44+R()*50,y:40+R()*44,w:58+R()*34,h:20+R()*16,a:(R()-.5)*.1});
  const varyB=(b,k)=>{const o={...b},amp=[20,13,9,7][Math.min(3,k)]-.5*L,ks=shuffle(['x','y','w','h'],R).slice(0,k<2?2:1);ks.forEach(q=>{o[q]+=(R()<.5?-1:1)*amp*(q==='h'?.8:1);if(q==='w'||q==='h')o[q]=Math.max(14,o[q])});return o};
  const far=(a,b)=>hole?Math.max(...['x','y','w','h'].map(k=>Math.abs(a[k]-b[k]))):Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
  const Q=[...Array(ROUNDS)].map((_,k)=>{const t=hole?box():edge(),o=[t];let g=0;while(o.length<4&&g++<200){const v=hole?varyB(t,k):vary(t,k);if(far(t,v)>=GAP&&o.every(z=>far(z,v)>=GAP-1))o.push(v)}while(o.length<4)o.push(hole?{...t,x:t.x+9*o.length}:t.map((v,i)=>i===o.length*3?-v-9:v));const op=shuffle([0,1,2,3],R);return{t,op:op.map(i=>o[i]),ok:op.indexOf(0)}});
  shell(el,sp,`${calmBtn()}<div class="mgt"></div><canvas class="mgcv" aria-label="ชิ้นที่ถืออยู่กับแผ่นที่เลือก"></canvas><div class="mgst" style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:8px">${[0,1,2,3].map(i=>`<button data-m="s${i}" aria-label="แบบที่ ${i+1}" style="padding:3px;border-radius:8px;border:2px solid var(--line);background:#0d1319;min-height:44px;min-width:0;cursor:pointer"><canvas style="display:block;width:100%"></canvas><span style="display:block;color:#dfe7f2;font-size:12px;line-height:1.7"></span></button>`).join('')}</div><p class="mgmsg" aria-live="polite"></p><button class="act primary mgbig" data-m="go">ทาบเลย<small>ผิดได้อีก ${MAX} ครั้ง</small></button>`);
  const cv=el.querySelector('.mgcv'),g=hidpi(cv,W,H),tb=el.querySelector('.mgt'),mm=el.querySelector('.mgmsg'),go=el.querySelector('[data-m=go]'),bs=[0,1,2,3].map(i=>el.querySelector(`[data-m=s${i}]`));
  const q=()=>Q[Math.min(rd,ROUNDS-1)],pts=(a,x0,w,y,s)=>a.map((v,i)=>[x0+w*i/(N-1),y+v*s]);
  const line=(G,p)=>p.forEach(([x,y],i)=>i?G.lineTo(x,y):G.moveTo(x,y));
  // ต้นขั้ว (ล่าง ขอบบนฉีก) และหน้าที่หลุด (บน ขอบล่างฉีก)
  function below(G,a,x0,w,y,h,s){const p=pts(a,x0,w,y,s);G.beginPath();line(G,p);G.lineTo(x0+w,y+h);G.lineTo(x0,y+h);G.closePath();G.fillStyle='#e6d8b4';G.fill();G.save();G.clip();G.strokeStyle='rgba(70,90,130,.35)';G.lineWidth=1;for(let k=0;k<4;k++){G.beginPath();G.moveTo(x0+8,y+24*s+k*15*s);G.lineTo(x0+w-8,y+24*s+k*15*s);G.stroke()}G.restore();G.beginPath();line(G,p);G.strokeStyle='#fffaf0';G.lineWidth=2.4*s;G.stroke()}
  function above(G,a,x0,w,y,h,s){const p=pts(a,x0,w,y,s);G.beginPath();G.moveTo(x0,y-h);G.lineTo(x0+w,y-h);p.slice().reverse().forEach(([x,yy])=>G.lineTo(x,yy));G.closePath();G.fillStyle='#f1e6c8';G.fill();G.save();G.clip();G.fillStyle='rgba(60,50,40,.55)';for(let k=0;k<3;k++)G.fillRect(x0+14,y-h+14+k*15,w*(.7-.16*k),3);G.restore();G.beginPath();line(G,p);G.strokeStyle='#fffaf0';G.lineWidth=2.2*s;G.stroke()}
  function env2(G,x,y,k,b,cut){G.save();G.translate(x,y);G.scale(k,k);const gr=G.createLinearGradient(0,0,0,150);gr.addColorStop(0,cut?'#8f2a22':'#c2352a');gr.addColorStop(1,cut?'#6d1d18':'#94231c');G.fillStyle=gr;G.fillRect(0,0,140,150);G.strokeStyle='rgba(255,210,120,.55)';G.lineWidth=1.5;G.strokeRect(5,5,130,140);
    G.strokeStyle='rgba(255,225,160,.5)';G.lineWidth=1;for(let i=1;i<14;i++){G.beginPath();G.moveTo(i*10,0);G.lineTo(i*10,i%5?4:8);G.moveTo(0,i*10);G.lineTo(i%5?4:8,i*10);G.stroke()}
    G.translate(b.x+b.w/2-10,b.y+b.h/2);G.rotate(b.a);if(cut){G.fillStyle='#0b0f14';G.fillRect(-b.w/2,-b.h/2,b.w,b.h);G.strokeStyle='#f0d9b0';G.lineWidth=1.4;G.strokeRect(-b.w/2,-b.h/2,b.w,b.h)}else{G.fillStyle='#e9c25a';G.fillRect(-b.w/2,-b.h/2,b.w,b.h);G.fillStyle='rgba(110,40,10,.75)';const n=Math.max(3,Math.round(b.w/13));for(let i=0;i<n;i++){const X=-b.w/2+5+i*(b.w-10)/n;G.fillRect(X,-b.h*.22,(b.w-10)/n-3,2.4);G.fillRect(X+2,-b.h*.02,2.4,b.h*.26);G.fillRect(X,b.h*.2,(b.w-10)/n-5,2.2)}}G.restore()}
  function draw(){const z=q();g.clearRect(0,0,W,H);const bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#2b2f33');bg.addColorStop(1,'#1a1d20');g.fillStyle=bg;g.fillRect(0,0,W,H);g.fillStyle='rgba(255,220,150,.05)';g.beginPath();g.ellipse(W/2,H/2,170,110,0,0,7);g.fill();
    g.font=font(12);const d=drop?Math.min(1,1-drop.t/520):0;
    if(hole){const o=sel>=0?z.op[sel]:null,sx=8+d*86,ox=172-d*78;if(o)env2(g,ox,44,1,o,0);else{g.setLineDash([5,5]);g.strokeStyle='#6d7a86';g.strokeRect(172.5,44.5,139,149);g.setLineDash([])}g.globalAlpha=drop?.72:1;env2(g,sx,44,1,z.t,1);g.globalAlpha=1;g.fillStyle='#efe4cc';g.fillText(cf.piece||'ชิ้นที่ถืออยู่',10,30);g.fillText(o?'แบบที่ '+(sel+1):'เลือกแบบข้างล่าง',174,30)}
    else{const o=sel>=0?z.op[sel]:null,gap=26*(1-d);if(o){below(g,o,20,280,140,98,1)}else{g.setLineDash([5,5]);g.strokeStyle='#6d7a86';g.strokeRect(20.5,140.5,279,96);g.setLineDash([]);g.fillStyle='#aab6c2';g.fillText('เลือกแบบข้างล่าง',116,194)}above(g,z.t,20,280,140-gap,82,1);g.fillStyle='#efe4cc';g.fillText(cf.piece||'ชิ้นที่ถืออยู่',22,22);
      if(drop&&!drop.ok&&d>=.7){g.globalAlpha=.9;z.t.forEach((v,i)=>{if(Math.abs(v-o[i])>=GAP-1){g.strokeStyle='#ff7a5c';g.lineWidth=2.5;g.beginPath();g.arc(20+280*i/(N-1),140+(v+o[i])/2,11,0,7);g.stroke()}});g.globalAlpha=1}}}
  function thumbs(){const z=q();bs.forEach((b,i)=>{const G=hidpi(b.querySelector('canvas'),TW,TH);G.fillStyle='#22272c';G.fillRect(0,0,TW,TH);if(hole)env2(G,TW/2-39,2,.55,z.op[i],0);else below(G,z.op[i],6,TW-12,30,58,.62);const last=rd===ROUNDS-1&&cf.labels;b.querySelector('span').textContent=last?lab(i):'แบบที่ '+(i+1)})}
  // ป้ายชื่อขึ้นเฉพาะรอบสุดท้าย แบบที่ถูกต้องได้ป้าย cfg.last ถ้ามี
  const lab=i=>{const z=q(),l=(cf.labels||[]).slice(0,4);if(cf.last&&l.includes(cf.last)){const o=l.filter(x=>x!==cf.last);return i===z.ok?cf.last:o[i<z.ok?i:i-1]}return l[i]||'แบบที่ '+(i+1)};
  function ui(){const s=Math.max(0,Math.ceil(left/1000/TS()));tb.innerHTML=timerBar(CALM?MAX-miss:left,CALM?MAX:total,'รอบ '+Math.min(rd+1,ROUNDS)+'/'+ROUNDS+(CALM?'':' · เหลือ '+s+' วินาที'));mm.textContent=msg;bs.forEach((b,i)=>{b.style.borderColor=sel===i?'var(--lamp)':'var(--line)';b.style.opacity=bad.includes(i)?.4:1;b.disabled=!!drop||bad.includes(i);b.setAttribute('aria-pressed',sel===i)});if(go){go.disabled=sel<0||!!drop;go.querySelector('small').textContent='ผิดได้อีก '+Math.max(0,MAX-miss)+' ครั้ง'}}
  function land(){const ok=drop.ok;drop=null;if(ok){rd++;sel=-1;bad=[];if(rd>=ROUNDS){draw();return c.end('win')}msg='สนิท ชิ้นต่อไปคล้ายกันกว่าเดิม';env.sfx('click');thumbs()}else{miss++;bad.push(sel);sel=-1;msg=miss>=MAX?'':'ไม่สนิท ดูตรงที่วงแดงไว้เมื่อกี้';env.sfx('bad');if(miss>=MAX)return c.end('fail')}draw();ui()}
  function fit(){if(sel<0||drop||c.over)return;drop={t:q().ok===sel?620:1150,ok:q().ok===sel};env.sfx('paper');ui()}
  c.act=m=>{if(c.over)return;if(m==='calm'){calmFlip(el);msg=CALM?'ไม่จับเวลา นับแค่ครั้งที่ทาบผิด':'';return ui()}if(m==='go')return fit();const k=/^s([0-3])$/.exec(m);if(k&&!drop&&!bad.includes(+k[1])){sel=+k[1];msg='';env.sfx('click');draw();ui()}};
  let k=0;c.loop(dt=>{if(drop){drop.t-=dt;draw();if(drop.t<=0)return land()}else if(!CALM){left-=dt;if(left<=0){left=0;ui();return c.end('fail')}}if(++k%10===0)ui()});thumbs();draw();ui();
  c.state=()=>({type:'stub',mode:hole?'hole':'edge',rd,of:ROUNDS,sel,ok:q().ok,miss,max:MAX,left:Math.round(left),calm:CALM,over:c.over,dropping:!!drop,min:Math.min(...Q.map(z=>Math.min(...z.op.map((o,i)=>i===z.ok?99:far(z.t,o))))),lab:[0,1,2,3].map(lab)});
  c.solve=stay=>{let g0=0;while(!c.over&&g0++<20){drop=null;sel=q().ok;drop={t:0,ok:true};land()}if(!stay)c.ok()};
  c.fail=stay=>{if(!c.over)c.end('fail');if(!stay)c.ok()};return c}

// ---------- ตวงน้ำ: ห่อหนักเท่ากัน หย่อนลงหลอด ห่อที่น้ำขึ้นน้อยที่สุดคือทอง หลอดเติมน้ำไว้ไม่เท่ากัน ----------
// ระยะที่น้ำขึ้นของห่อจริงน้อยกว่าห่อหลอกอย่างน้อย GAP พิกเซลทุกรอบ และหลอดที่น้ำสูงสุด/ต่ำสุดหลังหย่อนไม่ใช่คำตอบเสมอไป (tests/s28.js ตรวจ)
function dunk(el,sp,env){const R=rng(sp.seed),L=sp.lvl,cf=sp.cfg||{},ROUNDS=cf.rounds||4,total=((cf.time||75)-7*L)*1000,MAX=Math.max(2,(cf.miss||3)-(L>=2?1:0)),W=320,H=236,GAP=6,Y0=206,TK=8;
  let rd=0,sel=-1,miss=0,left=total,msg='',wait=0,ph=0;const c=base(el,sp,env);
  const Q=[...Array(ROUNDS)].map((_,k)=>{const g=TK*2+Math.floor(R()*3),step=[14,11,9,7][Math.min(3,k)]-(L>=2&&k<3?1:0),ok=Math.floor(R()*4),lv=shuffle([40,58,74,90],R);
    return{ok,t:lv.map((v,i)=>({l:v+Math.floor(R()*9)-4,u:i===ok?g:g+Math.max(GAP,step)+Math.floor(R()*4),in:0,y:0,seen:0}))}});
  // หลอดของคำตอบต้องไม่ใช่หลอดที่น้ำต่ำสุดหลังหย่อนทุกรอบ: สลับระดับถ้าเดาได้จากความสูงอย่างเดียวเกินครึ่ง
  Q.forEach((q,k)=>{if(k%2){const m=q.t.reduce((a,z,i)=>z.l>q.t[a].l?i:a,0),o=q.t[q.ok].l;q.t[q.ok].l=q.t[m].l;if(m!==q.ok)q.t[m].l=o}});
  shell(el,sp,`${calmBtn()}<div class="mgt"></div><canvas class="mgcv" aria-label="หลอดแก้วสี่หลอด"></canvas><div class="mgst" style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:8px">${[0,1,2,3].map(i=>`<button data-m="d${i}" class="act" style="min-width:0;min-height:48px;padding:4px 2px;margin:0;text-align:center">หลอด ${i+1}<small></small></button>`).join('')}</div><p class="mgmsg" aria-live="polite"></p><button class="act primary mgbig" data-m="go">ห่อในหลอดนี้คือทอง<small></small></button>`);
  const cv=el.querySelector('.mgcv'),g=hidpi(cv,W,H),tb=el.querySelector('.mgt'),mm=el.querySelector('.mgmsg'),go=el.querySelector('[data-m=go]'),bs=[0,1,2,3].map(i=>el.querySelector(`[data-m=d${i}]`));
  const q=()=>Q[Math.min(rd,ROUNDS-1)],X=i=>40+i*80;
  function draw(){g.clearRect(0,0,W,H);const bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#2a2420');bg.addColorStop(.86,'#1b1714');bg.addColorStop(.87,'#4a3322');bg.addColorStop(1,'#2e1f15');g.fillStyle=bg;g.fillRect(0,0,W,H);
    const gl=g.createRadialGradient(W/2,-20,10,W/2,-20,230);gl.addColorStop(0,'rgba(255,205,130,.34)');gl.addColorStop(1,'rgba(255,205,130,0)');g.fillStyle=gl;g.fillRect(0,0,W,H);
    q().t.forEach((z,i)=>{const x=X(i),w=20,top=48,h=z.l+z.u*z.y,wob=z.in&&z.y<1?Math.sin(ph/50)*2*(1-z.y):Math.sin(ph/700+i)*.5,wy=Y0-h;
      // เงาบนโต๊ะ น้ำ ห่อ แก้ว
      g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(x,Y0+5,w+6,5,0,0,7);g.fill();
      const wa=g.createLinearGradient(x-w,0,x+w,0);wa.addColorStop(0,'rgba(90,160,190,.75)');wa.addColorStop(.4,'rgba(150,215,235,.55)');wa.addColorStop(1,'rgba(60,120,150,.8)');g.fillStyle=wa;g.fillRect(x-w+2,wy,2*w-4,h-2);
      g.fillStyle='rgba(215,245,255,.85)';g.beginPath();g.ellipse(x,wy+wob*.4,w-2,3.2+Math.abs(wob)*.4,0,0,7);g.fill();
      const py=z.in?(26+(Y0-10-26)*Math.min(1,z.y*1.15)):26;g.save();g.translate(x,py);g.rotate(z.in?.12*(i%2?1:-1):0);g.fillStyle='#b8261d';g.fillRect(-10,-8,20,15);g.fillStyle='#8f1a14';g.beginPath();g.moveTo(-10,-8);g.lineTo(2,0);g.lineTo(-10,7);g.fill();g.fillStyle='rgba(255,220,150,.35)';g.fillRect(-10,-8,20,2);g.restore();
      g.strokeStyle='#d9cdb4';g.lineWidth=.8;g.beginPath();g.moveTo(x,0);g.lineTo(x,py-8);g.stroke();
      g.strokeStyle='rgba(225,240,248,.75)';g.lineWidth=1.8;g.beginPath();g.moveTo(x-w,top);g.lineTo(x-w,Y0-6);g.quadraticCurveTo(x-w,Y0,x-w+6,Y0);g.lineTo(x+w-6,Y0);g.quadraticCurveTo(x+w,Y0,x+w,Y0-6);g.lineTo(x+w,top);g.stroke();g.beginPath();g.ellipse(x,top,w,4,0,0,7);g.stroke();
      g.fillStyle='rgba(255,255,255,.16)';g.fillRect(x-w+4,top+6,3,Y0-top-14);
      // ขีดบอกระดับ ทุก TK พิกเซล ขีดยาวทุกห้าขีด
      g.fillStyle='rgba(255,246,222,.85)';for(let k=1;k*TK<Y0-top-6;k++)g.fillRect(x+w-(k%5?6:11),Y0-k*TK-.5,k%5?6:11,1.1);
      g.font=font(10);for(let k=5;k*TK<Y0-top-6;k+=5)g.fillText(k,x+w+3,Y0-k*TK+3.5);
      if(sel===i){g.strokeStyle='#f2c14e';g.lineWidth=2;g.strokeRect(x-w-7,top-10,2*w+22,Y0-top+18)}})}
  function ui(){const s=Math.max(0,Math.ceil(left/1000/TS()));tb.innerHTML=timerBar(CALM?MAX-miss:left,CALM?MAX:total,'รอบ '+Math.min(rd+1,ROUNDS)+'/'+ROUNDS+(CALM?'':' · เหลือ '+s+' วินาที'));mm.textContent=msg;bs.forEach((b,i)=>{b.querySelector('small').textContent=q().t[i].in?'ยกขึ้น':'หย่อน';b.style.borderColor=sel===i?'var(--lamp)':'';b.disabled=wait>0;b.setAttribute('aria-pressed',!!q().t[i].in)});if(go){go.disabled=sel<0||wait>0;go.querySelector('small').textContent=sel<0?'หย่อนก่อนสักหลอด':'หลอด '+(sel+1)+' · ผิดได้อีก '+Math.max(0,MAX-miss)+' ครั้ง'}}
  function pickIt(){if(sel<0||wait>0||c.over)return;const z=q();if(sel===z.ok){rd++;sel=-1;if(rd>=ROUNDS){rd=ROUNDS;draw();return c.end('win')}msg='ใช่ น้ำขึ้นแค่นิดเดียว ชุดต่อไปใกล้กันกว่าเดิม';env.sfx('click')}else{miss++;const d=Math.round(z.t[sel].u/TK*10)/10;msg=miss>=MAX?'':'หลอด '+(sel+1)+' น้ำขึ้นไป '+d+' ขีด ยังมีหลอดที่ขึ้นน้อยกว่านี้';sel=-1;env.sfx('bad');if(miss>=MAX)return c.end('fail');wait=500}draw();ui()}
  c.act=m=>{if(c.over)return;if(m==='calm'){calmFlip(el);msg=CALM?'ไม่จับเวลา นับแค่ครั้งที่เลือกผิด':'';return ui()}if(m==='go')return pickIt();const k=/^d([0-3])$/.exec(m);if(k&&wait<=0){const z=q().t[+k[1]];z.in=z.in?0:1;if(z.in){sel=+k[1];z.seen=1}else if(sel===+k[1])sel=-1;msg='';env.sfx(z.in?'drip':'click');draw();ui()}};
  let k=0;c.loop(dt=>{ph+=dt;if(wait>0){wait-=dt;if(wait<=0)ui()}q().t.forEach(z=>{z.y=z.in?Math.min(1,z.y+dt/520):Math.max(0,z.y-dt/320)});if(!CALM){left-=dt;if(left<=0){left=0;ui();return c.end('fail')}}if(++k%2===0)draw();if(k%10===0)ui()});draw();ui();
  c.state=()=>({type:'dunk',rd,of:ROUNDS,sel,ok:q().ok,miss,max:MAX,left:Math.round(left),calm:CALM,over:c.over,rise:q().t.map(z=>z.u),lv:q().t.map(z=>z.l),gap:Math.min(...Q.map(z=>Math.min(...z.t.map((o,i)=>i===z.ok?99:o.u-z.t[z.ok].u)))),low:Q.filter(z=>z.t.every((o,i)=>i===z.ok||o.l+o.u>z.t[z.ok].l+z.t[z.ok].u)).length,top:Math.max(...Q.map(z=>Math.max(...z.t.map(o=>o.l+o.u))))});
  c.solve=stay=>{let g0=0;while(!c.over&&g0++<20){wait=0;sel=q().ok;pickIt()}if(!stay)c.ok()};
  c.fail=stay=>{if(!c.over)c.end('fail');if(!stay)c.ok()};return c}

// ---------- ปลุกทั้งซอย: บ้านที่มีเส้นโยงคือบ้านที่รู้จักกัน เลือกบ้านเริ่ม ไฟลามเป็นทอด ๆ ได้ไม่กี่ทอด ต้องติดครบทุกหลัง ----------
// ทุกแผนที่มีคำตอบเสมอ และมีคำตอบไม่เกินราวหนึ่งในยี่สิบของทางเลือกทั้งหมด (tests/s29.js ตรวจ)
const WKR=[{n:8,k:2,h:1,cols:3},{n:11,k:2,h:2,cols:4},{n:14,k:3,h:2,cols:4}];
function wkMap(R,o){const W=320,H=250;for(let tr=0;tr<900;tr++){const rows=Math.ceil(o.n/o.cols),cells=shuffle([...Array(rows*o.cols).keys()],R).slice(0,o.n).sort((a,b)=>a-b),dx=(W-56)/(o.cols-1),dy=(H-74)/Math.max(1,rows-1);
    const V=cells.map(c=>[28+c%o.cols*dx+(R()-.5)*dx*.3,40+(c/o.cols|0)*dy+(R()-.5)*Math.min(18,dy*.4)]),D=(a,b)=>Math.hypot(V[a][0]-V[b][0],V[a][1]-V[b][1]),E=[];
    const cr=(a,b,c,d)=>{if(a===c||a===d||b===c||b===d)return 0;const s=(p,q,r)=>Math.sign((V[q][0]-V[p][0])*(V[r][1]-V[p][1])-(V[q][1]-V[p][1])*(V[r][0]-V[p][0]));return s(a,b,c)!==s(a,b,d)&&s(c,d,a)!==s(c,d,b)};
    const near=(a,b)=>V.some((v,i)=>{if(i===a||i===b)return 0;const L2=D(a,b)**2,t=((v[0]-V[a][0])*(V[b][0]-V[a][0])+(v[1]-V[a][1])*(V[b][1]-V[a][1]))/L2;return t>0&&t<1&&Math.hypot(v[0]-V[a][0]-t*(V[b][0]-V[a][0]),v[1]-V[a][1]-t*(V[b][1]-V[a][1]))<21});
    const P=[];for(let a=0;a<o.n;a++)for(let b=a+1;b<o.n;b++)P.push([a,b,D(a,b)*(1+R()*.5)]);P.sort((x,y)=>x[2]-y[2]);const root=[...Array(o.n).keys()],f=x=>root[x]===x?x:f(root[x]);
    const ok=(a,b)=>!near(a,b)&&!E.some(e=>cr(a,b,e[0],e[1]));P.forEach(([a,b])=>{if(f(a)!==f(b)&&ok(a,b)){root[f(a)]=f(b);E.push([a,b])}});if(E.length!==o.n-1)continue;
    let ex=1+Math.floor(R()*3);P.forEach(([a,b,d])=>{if(ex&&d<dx*1.5&&!E.some(e=>e[0]===a&&e[1]===b)&&ok(a,b)){ex--;E.push([a,b])}});
    const sol=[];let all=0;const go=(s,i)=>{if(s.length===o.k){all++;if(wkLit(o,E,s).every(x=>x>=0))sol.push(s);return}for(let j=i;j<o.n;j++)go([...s,j],j+1)};go([],0);
    if(sol.length&&sol.length<=Math.max(2,all*.05))return{...o,V,E,sol,all}}
  return null}
// ทอดที่ไฟไปถึงแต่ละหลัง (-1 = ไม่ถึง)
function wkLit(o,E,s){const d=Array(o.n).fill(-1);s.forEach(i=>d[i]=0);for(let h=0;h<o.h;h++){const nx=[];E.forEach(([a,b])=>{if(d[a]===h&&d[b]<0)nx.push(b);if(d[b]===h&&d[a]<0)nx.push(a)});nx.forEach(i=>d[i]=h+1)}return d}
function wake(el,sp,env){const R=rng(sp.seed),L=sp.lvl,cf=sp.cfg||{},ROUNDS=Math.min(3,cf.rounds||3),total=((cf.time||80)-7*L)*1000,MAX=Math.max(3,(cf.miss||4)-(L>=2?1:0)),W=320,H=250;
  const Q=WKR.slice(0,ROUNDS).map(o=>wkMap(R,o));let rd=0,sel=[],miss=0,left=total,msg='',run=null,rt=0,ph=0,cur=0;const c=base(el,sp,env);
  shell(el,sp,`${calmBtn()}<div class="mgt"></div><div style="position:relative"><canvas class="mgcv" aria-label="แผนที่ซอย"></canvas><div class="mgst" style="position:absolute;inset:0"></div></div><p class="mgmsg" aria-live="polite"></p><button class="act primary mgbig" data-m="go">เคาะประตู<small></small></button>`);
  const cv=el.querySelector('.mgcv'),g=hidpi(cv,W,H),tb=el.querySelector('.mgt'),st=el.querySelector('.mgst'),mm=el.querySelector('.mgmsg'),go=el.querySelector('[data-m=go]');
  const q=()=>Q[Math.min(rd,ROUNDS-1)];
  function btns(){st.innerHTML=q().V.map((v,i)=>`<button data-m="h${i}" aria-label="บ้านหลังที่ ${i+1}" aria-pressed="false" style="position:absolute;left:${v[0]/W*100}%;top:${v[1]/H*100}%;width:46px;height:46px;min-height:46px;margin:-23px 0 0 -23px;padding:0;background:transparent;border:0;border-radius:23px"></button>`).join('')}
  function house(x,y,lv,on,i){// lv 0 มืด 1 สว่างเต็ม
    if(lv>0){const gl=g.createRadialGradient(x,y,2,x,y,34);gl.addColorStop(0,`rgba(255,206,120,${.5*lv})`);gl.addColorStop(1,'rgba(255,206,120,0)');g.fillStyle=gl;g.fillRect(x-34,y-34,68,68)}
    g.fillStyle='rgba(0,0,0,.35)';g.fillRect(x-12,y+10,26,4);g.fillStyle=['#33404c','#3c3f4a','#2f3d3f','#413b45'][i%4];g.fillRect(x-12,y-6,24,17);
    g.fillStyle=['#5a3a34','#3f4a5c','#4c4a38','#4f3b4c'][(i*7)%4];g.beginPath();g.moveTo(x-16,y-5);g.lineTo(x,y-17);g.lineTo(x+16,y-5);g.fill();
    g.fillStyle=lv>0?`rgba(255,${200+Math.sin(ph/240+i)*14|0},110,${.35+.65*lv})`:'#141b22';g.fillRect(x-8,y-1,6,7);g.fillRect(x+2,y-1,6,7);g.fillStyle='#1c242b';g.fillRect(x-1.6,y+3,3.2,8);
    if(on){g.strokeStyle='#ffd878';g.lineWidth=2.4;g.beginPath();g.arc(x,y-1,21,0,7);g.stroke()}}
  function draw(){const o=q(),d=run&&run.d;g.clearRect(0,0,W,H);const bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#0b1220');bg.addColorStop(1,'#131c22');g.fillStyle=bg;g.fillRect(0,0,W,H);
    for(let i=0;i<26;i++){const a=.25+.25*Math.sin(ph/900+i*2.1);g.fillStyle=`rgba(210,225,255,${a})`;g.fillRect((i*71)%W,(i*29)%22,1.4,1.4)}
    const lvl=i=>!run||d[i]<0?0:Math.max(0,Math.min(1,(rt-d[i]*620)/320));
    o.E.forEach(([a,b])=>{const A=o.V[a],B=o.V[b],hot=run&&d[a]>=0&&d[b]>=0&&Math.min(lvl(a),lvl(b))>0;g.strokeStyle=hot?'rgba(255,206,120,.85)':'rgba(150,170,185,.55)';g.lineWidth=hot?3:2.2;g.setLineDash(hot?[]:[5,4]);g.beginPath();g.moveTo(...A);g.lineTo(...B);g.stroke();g.setLineDash([]);
      // คนเดินไปเคาะบ้านถัดไป
      if(run&&d[a]!==d[b]&&d[a]>=0&&d[b]>=0){const f=d[a]<d[b]?[A,B,d[a]]:[B,A,d[b]],t=(rt-f[2]*620-160)/460;if(t>0&&t<1){g.fillStyle='#fff3cf';g.beginPath();g.arc(f[0][0]+(f[1][0]-f[0][0])*t,f[0][1]+(f[1][1]-f[0][1])*t-Math.abs(Math.sin(t*12))*2,3.4,0,7);g.fill()}}});
    o.V.forEach((v,i)=>house(v[0],v[1],run?lvl(i):0,sel.includes(i),i));
    if(run&&run.bad&&rt>o.h*620+400)o.V.forEach((v,i)=>{if(d[i]<0){g.strokeStyle='#ff8a70';g.lineWidth=2;g.beginPath();g.arc(v[0],v[1]-1,19,0,7);g.stroke()}})}
  function ui(){const s=Math.max(0,Math.ceil(left/1000/TS())),o=q();tb.innerHTML=timerBar(CALM?MAX-miss:left,CALM?MAX:total,'ซอยที่ '+Math.min(rd+1,ROUNDS)+'/'+ROUNDS+' · เริ่มได้ '+o.k+' หลัง · เคาะต่อกันได้ '+o.h+' ทอด'+(CALM?'':' · '+s+' วินาที'));mm.textContent=msg;[...st.children].forEach((b,i)=>b.setAttribute('aria-pressed',sel.includes(i)));if(go){go.disabled=sel.length!==o.k||!!run;go.querySelector('small').textContent=sel.length<o.k?'เลือกอีก '+(o.k-sel.length)+' หลัง':'พลาดได้อีก '+Math.max(0,MAX-miss)+' ครั้ง'}}
  function settle(){if(!run)return;const bad=run.bad,n=run.d.filter(x=>x<0).length;run=null;if(!bad){rd++;sel=[];if(rd>=ROUNDS){run={d:Q[ROUNDS-1].V.map(()=>0),bad:0};rt=9999;draw();return c.end('win')}msg='ติดครบทุกหลัง ช่วงถัดไปของซอยบ้านเยอะกว่าเดิม';btns()}else{miss++;msg=miss>=MAX?'':'ยังมืดอยู่ '+n+' หลัง ลองย้ายบ้านเริ่ม';env.sfx('bad');if(miss>=MAX)return c.end('fail')}draw();ui()}
  function knock(){if(run||sel.length!==q().k||c.over)return;const d=wkLit(q(),q().E,sel);run={d,bad:d.some(x=>x<0)?1:0};rt=0;msg='';env.sfx('knock');ui()}
  c.act=m=>{if(c.over)return;if(m==='calm'){calmFlip(el);msg=CALM?'ไม่จับเวลา นับแค่ครั้งที่พลาด':'';return ui()}if(m==='go')return knock();const k=/^h(\d+)$/.exec(m);if(k&&!run){const i=+k[1];if(sel.includes(i))sel=sel.filter(x=>x!==i);else{if(sel.length>=q().k)sel.shift();sel.push(i)}msg='';env.sfx('click');draw();ui()}};
  let k=0;c.loop(dt=>{ph+=dt;if(run){rt+=dt;if(rt>q().h*620+(run.bad?1500:900))settle();if(c.over)return}else if(!CALM){left-=dt;if(left<=0){left=0;ui();return c.end('fail')}}if(++k%2===0)draw();if(k%10===0)ui()});btns();draw();ui();
  c.state=()=>({type:'wake',rd,of:ROUNDS,sel:sel.slice(),miss,max:MAX,left:Math.round(left),calm:CALM,over:c.over,run:!!run,sol:q().sol[0],maps:Q.map(o=>({n:o.n,k:o.k,h:o.h,sols:o.sol.length,all:o.all,V:o.V.map(v=>v.map(Math.round))}))});
  c.solve=stay=>{let z=0;while(!c.over&&z++<9){run=null;sel=q().sol[0].slice();knock();settle()}if(!stay)c.ok()};
  c.fail=stay=>{if(!c.over)c.end('fail');if(!stay)c.ok()};return c}

// ---------- สับราง: แตะตู้ = ตัดตรงหน้าตู้นั้น แตะรางพัก = ดันเข้าไป แตะตู้ในรางพัก = ลากออกมาต่อท้ายตั้งแต่หัวถึงตู้นั้น ----------
// cfg.rounds=[{cars:[[ชื่อ,สี]..],from:[..],goal:[ลำดับใหม่],caps:[ความจุรางพัก..]}] ทุกด่านต้องมีคำตอบ (shSolve หาทางสั้นสุด tests/s30.js ตรวจ)
function shMoves(s,caps){const o=[],[m,...sd]=s;for(let i=0;i<sd.length;i++){for(let k=0;k<m.length;k++)if(m.length-k+sd[i].length<=caps[i]){const n=[m.slice(0,k),...sd.map((x,j)=>j===i?[...m.slice(k),...x]:x)];o.push([['in',i,k],n])}
  for(let k=1;k<=sd[i].length;k++)o.push([['out',i,k-1],[[...m,...sd[i].slice(0,k)],...sd.map((x,j)=>j===i?x.slice(k):x)]])}return o}
function shSolve(s,goal,caps){const key=x=>x.map(a=>a.join('')).join('|'),end=key([goal,...caps.map(()=>[])]),seen=new Map([[key(s),null]]);let q=[s];while(q.length){const nx=[];for(const a of q){if(key(a)===end){const r=[];let k=end;while(seen.get(k)){const[z,mv]=seen.get(k);r.unshift(mv);k=z}return r}
    for(const[mv,b]of shMoves(a,caps)){const kb=key(b);if(!seen.has(kb)){seen.set(kb,[key(a),mv]);nx.push(b)}}}q=nx}return null}
function shunt(el,sp,env){const L=sp.lvl,cf=sp.cfg||{},RD=cf.rounds,total=((cf.time||100)-7*L)*1000,W=320,H=84;
  let rd=0,st=null,cut=-1,left=total,msg='',mv=0,ph=0,puff=0;const c=base(el,sp,env),q=()=>RD[Math.min(rd,RD.length-1)],par=r=>shSolve([r.from,...r.caps.map(()=>[])],r.goal,r.caps).length,PAR=RD.map(par),cap=()=>PAR[Math.min(rd,RD.length-1)]*3+2;
  const reset=()=>{st=[q().from.slice(),...q().caps.map(()=>[])];cut=-1;mv=0};reset();
  shell(el,sp,`${calmBtn()}<div class="mgt"></div><canvas class="mgcv" aria-hidden="true"></canvas><div class="shg"></div><div class="shy"></div><p class="mgmsg" aria-live="polite"></p><button class="act" data-m="re">เรียงใหม่ตั้งแต่ต้น<small>ไม่เสียอะไรนอกจากเวลา</small></button>`);
  const cv=el.querySelector('.mgcv'),g=hidpi(cv,W,H),tb=el.querySelector('.mgt'),gl=el.querySelector('.shg'),yd=el.querySelector('.shy'),mm=el.querySelector('.mgmsg');
  const chip=(i,tag,at,cls)=>`<${tag} class="shc ${cls||''}" style="--c:${q().cars[i][1]}" ${at}><i></i><span>${esc(q().cars[i][0])}</span></${tag}>`;
  function yard(){const o=q();gl.innerHTML=`<span class="shl">ต้องได้แบบนี้</span><div class="shr">${'<b class="sho">หัว</b>'+o.goal.map(i=>chip(i,'span','','mini')).join('')}</div>`;
    yd.innerHTML=`<span class="shl">รางหลัก</span><div class="shr main"><b class="sho">หัว</b>${st[0].map((i,k)=>chip(i,'button',`data-m="m${k}" aria-label="ตัดหน้าตู้${esc(o.cars[i][0])}" aria-pressed="${cut>=0&&k>=cut}"`,cut>=0&&k>=cut?'on':'')).join('')}</div>`+
     o.caps.map((n,i)=>{const s=st[i+1],need=cut>=0?st[0].length-cut:0,ok=cut>=0&&need+s.length<=n;return `<span class="shl">รางพัก ${i+1} · จุได้ ${n} ตู้</span><div class="shr side">${s.map((x,k)=>chip(x,'button',`data-m="s${i}_${k}" aria-label="ลากออกมาถึงตู้${esc(o.cars[x][0])}"`)).join('')}<button class="shp ${ok?'go':''}" data-m="p${i}" ${cut>=0?'':'disabled'}>${cut<0?(s.length?'แตะตู้เพื่อลากกลับ':'ว่าง'):ok?'ดันเข้ารางนี้':'ไม่พอ'}</button></div>`}).join('')}
  function draw(){const p=CALM?0:1-left/total;g.clearRect(0,0,W,H);const b=g.createLinearGradient(0,0,0,H);b.addColorStop(0,'#0a1018');b.addColorStop(1,'#1a2228');g.fillStyle=b;g.fillRect(0,0,W,H);
    for(let i=0;i<5;i++){g.fillStyle=`rgba(190,205,215,${.05+.02*Math.sin(ph/1700+i)})`;g.beginPath();g.ellipse((i*83+ph/60*(i%2?1:.6))%(W+120)-60,30+i*9,70,10,0,0,7);g.fill()}
    g.strokeStyle='#59646b';g.lineWidth=1.6;[[W/2-9,W/2-62],[W/2+9,W/2+62]].forEach(([a,z])=>{g.beginPath();g.moveTo(a,34);g.lineTo(z,H);g.stroke()});for(let i=0;i<7;i++){const y=37+i*i*1.1,w=9+(y-34)*1.06;g.strokeStyle='rgba(98,82,66,.8)';g.lineWidth=1+i*.35;g.beginPath();g.moveTo(W/2-w,y);g.lineTo(W/2+w,y);g.stroke()}
    // ไฟหัวรถอีกขบวนที่ใกล้เข้ามา ใหญ่ขึ้นตามเวลา
    const r=2+p*p*15,G=g.createRadialGradient(W/2,30,1,W/2,30,14+p*88);G.addColorStop(0,`rgba(255,238,190,${.55+.4*p})`);G.addColorStop(1,'rgba(255,220,150,0)');g.fillStyle=G;g.fillRect(0,0,W,H);g.fillStyle='#fff6da';g.beginPath();g.arc(W/2,30+Math.sin(ph/90)*p*1.2,r,0,7);g.fill();
    const red=p<.7||Math.sin(ph/180)>0;[[34,'#e2483a',red],[W-34,'#59c47c',!red]].forEach(([x,col,on])=>{g.fillStyle='#20282d';g.fillRect(x-2,24,4,H);g.fillStyle='#11171b';g.fillRect(x-8,12,16,20);g.fillStyle=on?col:'#2b3338';g.beginPath();g.arc(x,22,5,0,7);g.fill();if(on){const z=g.createRadialGradient(x,22,2,x,22,26);z.addColorStop(0,col+'88');z.addColorStop(1,col+'00');g.fillStyle=z;g.fillRect(x-26,0,52,52)}});
    if(puff>0){const z=1-puff/900,x=W/2+92,y=64-z*26,rr=10+z*22,S=g.createRadialGradient(x,y,1,x,y,rr);S.addColorStop(0,`rgba(225,232,238,${.38*(1-z)})`);S.addColorStop(1,'rgba(225,232,238,0)');g.fillStyle=S;g.fillRect(x-rr,y-rr,rr*2,rr*2)}}
  function ui(){const s=Math.max(0,Math.ceil(left/1000/TS()));tb.innerHTML=timerBar(CALM?cap()-mv:left,CALM?cap():total,(RD.length>1?'ขบวนที่ '+Math.min(rd+1,RD.length)+'/'+RD.length+' · ':'')+'สับไป '+mv+' ครั้ง'+(CALM?' จาก '+cap():' · '+s+' วินาที'));mm.textContent=msg}
  function after(){mv++;cut=-1;puff=900;env.sfx('metal');const o=q();if(st[0].join()===o.goal.join()){rd++;if(rd>=RD.length){yard();return c.end('win')}reset();msg='เข้าที่แล้ว ขบวนถัดไปยาวกว่า';return}
    msg=st[0].length===o.goal.length?'ต่อครบทุกตู้แล้ว แต่ลำดับยังไม่ตรง':'';if(CALM&&mv>=cap())c.end('fail')}
  c.act=m=>{if(c.over)return;let k;if(m==='calm'){calmFlip(el);msg=CALM?'ไม่จับเวลา นับแค่จำนวนครั้งที่สับ':'';return ui()}
    if(m==='re'){reset();msg='ทุกตู้กลับไปที่เดิม';env.sfx('click')}
    else if(k=/^m(\d+)$/.exec(m)){cut=cut===+k[1]?-1:+k[1];msg=cut<0?'':'ตัดตรงนี้ '+(st[0].length-cut)+' ตู้ท้ายจะหลุดออกไป เลือกรางพัก';env.sfx('click')}
    else if(k=/^p(\d+)$/.exec(m)){const i=+k[1],n=cut<0?0:st[0].length-cut;if(!n)return;if(n+st[i+1].length>q().caps[i]){msg='รางพักนี้จุได้ '+q().caps[i]+' ตู้ เข้าไม่หมด';env.sfx('bad')}else{st[i+1]=[...st[0].slice(cut),...st[i+1]];st[0]=st[0].slice(0,cut);after()}}
    else if(k=/^s(\d+)_(\d+)$/.exec(m)){const i=+k[1]+1,n=+k[2]+1;st[0]=[...st[0],...st[i].slice(0,n)];st[i]=st[i].slice(n);after()}
    if(!c.over){yard();ui()}};
  let k=0;c.loop(dt=>{ph+=dt;if(puff>0)puff-=dt;if(!CALM){left-=dt;if(left<=0){left=0;ui();return c.end('fail')}}if(++k%2===0)draw();if(k%10===0)ui()});yard();draw();ui();
  c.state=()=>({type:'shunt',rd,of:RD.length,st:st.map(x=>x.slice()),cut,mv,par:PAR,left:Math.round(left),calm:CALM,over:c.over});
  c.solve=stay=>{let z=0;while(!c.over&&z++<60){const p=shSolve(st,q().goal,q().caps)[0];if(p[0]==='in'){cut=-1;c.act('m'+p[2]);c.act('p'+p[1])}else c.act('s'+p[1]+'_'+p[2])}if(!stay)c.ok()};
  c.fail=stay=>{if(!c.over)c.end('fail');if(!stay)c.ok()};return c}

// ---------- ตรวจตั๋ว: ตั๋วไหลมาทีละใบ ตัดสินเร็ว ๆ ว่าใบนี้เก็บหรือปล่อย ตามป้ายกติกาข้างบน ----------
// กติกา: รูเจาะต้องเป็นรูป cfg.hole และตั๋วต้องเรียบ (ไม่มีรอยพับ รอยเปื้อน มุมงอ) ครึ่งแรกต่างกันแค่รอยพับ ครึ่งหลังรูปรูปนเข้ามาด้วย
const PHOLES=['moon','star','heart','ring'],PHN={moon:'จันทร์เสี้ยว',star:'ดาว',heart:'หัวใจ',ring:'วงแหวน'};
function phPath(g,t,x,y,r){g.beginPath();if(t==='moon'){g.arc(x,y,r,.6,5.7);g.arc(x+r*.55,y,r*.78,5.2,1.1,true)}else if(t==='star'){for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.45:r*1.08;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}}
  else if(t==='heart'){g.moveTo(x,y+r);g.bezierCurveTo(x-r*1.7,y-r*.2,x-r*.7,y-r*1.4,x,y-r*.4);g.bezierCurveTo(x+r*.7,y-r*1.4,x+r*1.7,y-r*.2,x,y+r)}else{g.arc(x,y,r,0,7);g.moveTo(x+r*.45,y);g.arc(x,y,r*.45,0,7,true)}g.closePath();g.fill('evenodd')}
function punch(el,sp,env){const R=rng(sp.seed),L=sp.lvl,cf=sp.cfg||{},N=(cf.n||14),HOLE=cf.hole||'moon',total=((cf.time||60)-5*L)*1000,MAX=Math.max(2,(cf.miss||4)-(L>=2?1:0)),W=320,H=196;
  // ชนิด: t = เป้าหมาย · f = รูปรูถูกแต่มีรอยใช้ · h = เรียบแต่รูปรูผิด · x = ผิดทั้งคู่
  const half=Math.ceil(N/2),nt=Math.round(N*.36),mk=(a,n)=>Array(n).fill(a),A=shuffle([...mk('t',Math.floor(nt/2)),...mk('f',half-Math.floor(nt/2))],R),b2=N-half,t2=nt-Math.floor(nt/2),B=shuffle([...mk('t',t2),...mk('h',Math.ceil((b2-t2)*.6)),...mk('f',b2-t2-Math.ceil((b2-t2)*.6))],R);
  const Q=[...A,...B].map(k=>({k,hole:k==='h'?PHOLES.filter(x=>x!==HOLE)[R()*3|0]:HOLE,wear:k==='f'?['fold','fold2','stain','ear','sweat'][R()*5|0]:'',hx:R(),no:1000+(R()*8999|0),col:R()*3|0,tilt:(R()-.5)*.07}));
  let i=0,left=total,miss=0,got=0,msg='',ph=0,fly=null;const c=base(el,sp,env);
  shell(el,sp,`${calmBtn()}<div class="mgt"></div><canvas class="mgcv" aria-label="ตั๋วใบที่กำลังตรวจ"></canvas><p class="mgmsg" aria-live="polite"></p><div class="btns duo"><button class="act mgbig" data-m="no">${esc(cf.pass||'ปล่อยผ่าน')}</button><button class="act primary mgbig" data-m="yes">${esc(cf.keep||'เก็บใบนี้')}</button></div>`);
  const cv=el.querySelector('.mgcv'),g=hidpi(cv,W,H),tb=el.querySelector('.mgt'),mm=el.querySelector('.mgmsg');
  function tk(o,x,y,rot,al){const w=212,h=104;g.save();g.globalAlpha=al;g.translate(x,y);g.rotate(rot);g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=10;g.shadowOffsetY=4;g.fillStyle=['#e9dcc0','#e4d9c8','#ece0bd'][o.col];g.beginPath();g.moveTo(-w/2,-h/2);if(o.wear==='ear'){g.lineTo(w/2-22,-h/2);g.lineTo(w/2,-h/2+22)}else g.lineTo(w/2,-h/2);g.lineTo(w/2,h/2);g.lineTo(-w/2,h/2);g.closePath();g.fill();g.shadowColor='transparent';
    if(o.wear==='ear'){g.fillStyle='#bfae8c';g.beginPath();g.moveTo(w/2-22,-h/2);g.lineTo(w/2,-h/2+22);g.lineTo(w/2-22,-h/2+22);g.fill()}
    g.fillStyle='#8f3a30';g.fillRect(-w/2,-h/2+9,w-(o.wear==='ear'?26:0),15);g.fillStyle='#f5ead2';g.font='600 10px sans-serif';g.textAlign='left';g.fillText((cf.txt||['ขบวน 87  ตู้นอน'])[0],-w/2+10,-h/2+20.5);g.fillStyle='#4a4034';g.font='11px sans-serif';g.fillText((cf.txt||['','คืนวันศุกร์'])[1],-w/2+10,-h/2+42);g.fillText((cf.txt||['','','เลขที่ '])[2]+(cf.txt?o.no%31+26:o.no),-w/2+10,-h/2+59);
    g.fillStyle='rgba(60,48,40,.8)';g.fillRect(-w/2+10,-h/2+68,64,8);g.fillStyle='rgba(74,64,52,.35)';for(let j=0;j<22;j++)g.fillRect(-w/2+10+j*4,h/2-16,j%3?1.4:2.6,9);
    if(o.wear==='fold'||o.wear==='fold2'){const fx=o.wear==='fold'?0:-w/6;(o.wear==='fold'?[fx]:[fx,w/6]).forEach(z=>{const G=g.createLinearGradient(z-9,0,z+9,0);G.addColorStop(0,'rgba(70,50,30,0)');G.addColorStop(.48,'rgba(70,50,30,.42)');G.addColorStop(.52,'rgba(255,250,235,.75)');G.addColorStop(1,'rgba(255,250,235,0)');g.fillStyle=G;g.fillRect(z-9,-h/2,18,h)})}
    if(o.wear==='stain'){g.strokeStyle='rgba(110,66,28,.55)';g.lineWidth=4;g.beginPath();g.arc(-w/5,8,24,0,7);g.stroke();g.fillStyle='rgba(110,66,28,.13)';g.fill()}
    if(o.wear==='sweat'){g.fillStyle='rgba(120,100,70,.3)';[[-70,34,17],[-52,40,13],[-84,22,10]].forEach(([a,b,r])=>{g.beginPath();g.ellipse(a,b,r*1.3,r,.4,0,7);g.fill()})}
    g.fillStyle='#10171b';phPath(g,o.hole,w/2-38-o.hx*30,18,12);g.restore()}
  function draw(){g.clearRect(0,0,W,H);const b=g.createLinearGradient(0,0,0,H);b.addColorStop(0,'#2a1c14');b.addColorStop(1,'#1a110c');g.fillStyle=b;g.fillRect(0,0,W,H);for(let j=0;j<6;j++){g.fillStyle='rgba(0,0,0,.16)';g.fillRect(0,38+j*28,W,1.4)}
    const sw=Math.sin(ph/760)*12,G=g.createRadialGradient(W/2+sw,102,16,W/2+sw,102,170);G.addColorStop(0,'rgba(255,205,130,.34)');G.addColorStop(1,'rgba(255,205,130,0)');g.fillStyle=G;g.fillRect(0,0,W,H);
    // ป้ายกติกา
    g.fillStyle='#d9ceb2';g.fillRect(8,6,W-16,26);g.fillStyle='#10171b';phPath(g,HOLE,28,19,8);g.fillStyle='#2b241c';g.font='600 12px sans-serif';g.textAlign='left';g.fillText('รู'+PHN[HOLE]+' + เรียบกริบ ไม่มีรอยเลย = เก็บ',44,23.5);
    const nx=Q[i+1];if(nx)tk(nx,W/2,112,nx.tilt,.28);if(Q[i])tk(Q[i],W/2,112+Math.max(0,1-(ph-t0)/160)*-60,Q[i].tilt,Math.min(1,(ph-t0)/120+.2));if(fly){const f=Math.min(1,(ph-fly.t)/260);tk(fly.o,W/2+(fly.y?1:-1)*f*300,112+f*20,(fly.y?1:-1)*f*.5,1-f);if(f>=1)fly=null}}
  let t0=-999;
  function ui(){const s=Math.max(0,Math.ceil(left/1000/TS()));tb.innerHTML=timerBar(CALM?MAX-miss:left,CALM?MAX:total,'ใบที่ '+Math.min(i+1,N)+'/'+N+' · เก็บได้ '+got+' · พลาด '+miss+'/'+MAX+(CALM?'':' · '+s+' วินาที'));mm.textContent=msg}
  function pick(y){const o=Q[i];if(!o||c.over)return;const ok=y===(o.k==='t');fly={o,y,t:ph};t0=ph;i++;if(ok){if(y)got++;msg=y?(cf.okText||'ใบนี้ไม่เคยอยู่ในกระเป๋าใคร'):'';env.sfx(y?'clue':'paper')}else{miss++;env.sfx('bad');msg=o.k==='t'?'ใบเมื่อกี้เรียบกริบ รู'+PHN[HOLE]+' ควรเก็บไว้':o.k==='h'?'ใบเมื่อกี้เรียบ แต่รูเป็นรูป'+PHN[o.hole]:'ใบเมื่อกี้มีรอยคนถือ';if(miss>=MAX){ui();return c.end('fail')}}
    if(i>=N){ui();return c.end('win')}ui()}
  c.act=m=>{if(c.over)return;if(m==='calm'){calmFlip(el);msg=CALM?'ไม่จับเวลา นับแค่ใบที่พลาด':'';return ui()}if(m==='yes'||m==='no')pick(m==='yes')};
  let k=0;c.loop(dt=>{ph+=dt/TS();if(!CALM){left-=dt;if(left<=0){left=0;ui();return c.end('fail')}}if(++k%2===0)draw();if(k%10===0)ui()});draw();ui();
  c.state=()=>({type:'punch',i,of:N,miss,max:MAX,got,left:Math.round(left),calm:CALM,over:c.over,kinds:Q.map(o=>o.k).join('')});
  c.solve=stay=>{let z=0;while(!c.over&&z++<99)pick(Q[i].k==='t');if(!stay)c.ok()};
  c.fail=stay=>{if(!c.over)c.end('fail');if(!stay)c.ok()};return c}

// ---------- จัดเตียง: วางคนลงเตียงบนล่างให้ตรงกับที่ทุกคนขอ คำขอที่ขัดกันขึ้นทันทีที่วาง ----------
// cfg.rounds=[{bays:[ชื่อช่อง..],p:[{n,c,s:คำพูด,r:[กติกา..]}]}] เตียง = ช่อง*2 + ชั้น (0 บน 1 ล่าง) คนน้อยกว่าเตียงได้ มีหลายคำตอบได้ ทุกด่านต้องมีคำตอบ (brSolve, tests/s31.js ตรวจ)
// กติกา: ['lv',0|1] ['bay',k..] ['nbay',k] ['over',คน] ['under',คน] ['same',คน] ['apart',คน] (คนละช่อง) ['next',คน] (ช่องติดกัน ชั้นเดียวกัน) ['far',คน] (ห่างเกินหนึ่งช่อง) ['alone'] (ช่องนั้นไม่มีใครอีก)
function brRule(r,i,at,n){const a=at[i];if(a==null)return null;const b=a>>1,l=a&1,[k,x,...z]=r;if(k==='lv')return l===x;if(k==='bay')return [x,...z].includes(b);if(k==='nbay')return b!==x;
  if(k==='alone'){const o=at.some((q,j)=>j!==i&&q!=null&&q>>1===b);return o?false:at.some(q=>q==null)?null:true}
  const q=at[x];if(q==null)return null;const c=q>>1,m=q&1;return k==='over'?b===c&&l===0:k==='under'?b===c&&l===1:k==='same'?b===c:k==='apart'?b!==c:k==='next'?Math.abs(b-c)===1&&l===m:k==='far'?Math.abs(b-c)>1:null}
const brOk=(rd,i,at)=>{const v=rd.p[i].r.map(r=>brRule(r,i,at));return v.includes(false)?false:v.includes(null)?null:true};
function brSolve(rd,all){const N=rd.p.length,M=rd.bays.length*2,out=[];const go=(i,at)=>{if(!all&&out.length)return;if(i===N){if(rd.p.every((_,k)=>brOk(rd,k,at)))out.push(at.slice());return}for(let b=0;b<M;b++)if(!at.includes(b)){at[i]=b;if(rd.p.every((_,k)=>brOk(rd,k,at)!==false))go(i+1,at);at[i]=null}};go(0,Array(N).fill(null));return all?out:out[0]||null}
function berth(el,sp,env){const L=sp.lvl,cf=sp.cfg||{},RD=cf.rounds,total=((cf.time||120)-8*L)*1000;let rd=0,at=[],sel=-1,left=total,mv=0,msg='',said='';const TX={rd:'ตู้ที่',on:'ลงเตียงแล้ว',go:'นอนเตียงไหน',mv:'ไปเตียงไหน',no:'ลุกขึ้นมานั่ง',up:'บน',dn:'ล่าง',next:'ตู้นี้เงียบแล้ว ตู้ถัดไปเสียงดังกว่า',...(cf.tx||{})};const c=base(el,sp,env),q=()=>RD[Math.min(rd,RD.length-1)],CAP=()=>q().p.length*4+2;
  const reset=()=>{at=Array(q().p.length).fill(null);sel=-1;mv=0};reset();
  shell(el,sp,`${calmBtn()}<div class="mgt"></div><div class="brw${cf.seat?' brs':''}"></div><p class="mgmsg" aria-live="polite"></p><div class="brp"></div>`);
  const tb=el.querySelector('.mgt'),bd=el.querySelector('.brw'),pp=el.querySelector('.brp'),mm=el.querySelector('.mgmsg');
  const zz=i=>cf.seat?`<svg viewBox="0 0 60 30" aria-hidden="true"><rect x="6" y="25" width="48" height="4" rx="1.5" fill="#8a6238"/><path class="brb" d="M19 27v-8c0-5 5-7 11-7s11 2 11 7v8z" fill="${q().p[i].c}"/><circle cx="30" cy="8" r="6" fill="#d3a184"/><path d="M24 7.5a6 6 0 0 1 12 0c-3-2.4-9-2.4-12 0z" fill="#231815"/></svg>`:`<svg viewBox="0 0 60 30" aria-hidden="true"><rect x="2" y="21" width="56" height="7" rx="3" fill="#e9e2d0"/><rect x="4" y="13" width="15" height="9" rx="4" fill="#fbf7ec"/><circle cx="13" cy="13" r="6.4" fill="#d3a184"/><path d="M6.8 12a6.4 6.4 0 0 1 12.6-1.6c-3 .2-8 0-12.6 1.6z" fill="#231815"/><path class="brb" d="M18 27V18c3-6 11-7 19-6s17 3 20 8v7z" fill="${q().p[i].c}"/></svg>`;
  function board(){const o=q();bd.innerHTML=o.bays.map((n,b)=>`<div class="brc"><span class="shl">${esc(n)}</span>${[0,1].map(l=>{const k=b*2+l,i=at.indexOf(k),v=i<0?null:brOk(o,i,at);return `<button class="brt ${i<0?'':v===false?'no':v?'ok':'on'} ${i>=0&&i===sel?'sel':''}" data-m="b${k}" aria-label="${esc(n)} ${l?TX.dn:TX.up} ${i<0?'ว่าง':esc(o.p[i].n)}"><small>${l?TX.dn:TX.up}</small>${i<0?'':zz(i)}<b>${i<0?'':esc(o.p[i].n)}</b></button>`}).join('')}</div>`).join('');
    pp.innerHTML=o.p.map((x,i)=>{const v=at[i]==null?null:brOk(o,i,at);return `<button class="brn ${sel===i?'sel':''} ${at[i]==null?'':v===false?'no':v?'ok':'on'}" data-m="p${i}" aria-pressed="${sel===i}"><i style="background:${x.c}"></i><span><b>${esc(x.n)}</b> ${esc(x.s)}</span><em>${at[i]==null?'ยังยืนอยู่':v===false?'ไม่ใช่แบบนี้':v?'พอใจ':'รอดูก่อน'}</em></button>`}).join('')}
  function ui(){const s=Math.max(0,Math.ceil(left/1000/TS()));tb.innerHTML=timerBar(CALM?CAP()-mv:left,CALM?CAP():total,(RD.length>1?TX.rd+' '+Math.min(rd+1,RD.length)+'/'+RD.length+' · ':'')+TX.on+' '+at.filter(x=>x!=null).length+'/'+q().p.length+(CALM?' · ย้ายได้อีก '+Math.max(0,CAP()-mv)+' ครั้ง':' · '+s+' วินาที'));mm.textContent=msg}
  function put(i,k){const j=at.indexOf(k),old=at[i];at[i]=k;if(j>=0&&j!==i)at[j]=old;sel=-1;mv++;env.sfx('paper');const o=q(),bad=o.p.findIndex((_,z)=>at[z]!=null&&brOk(o,z,at)===false);
    if(at.every(x=>x!=null)&&o.p.every((_,z)=>brOk(o,z,at))){rd++;if(rd>=RD.length){board();return c.end('win')}reset();msg=o.end||TX.next;env.sfx('clue');return}
    msg=bad>=0?o.p[bad].n+TX.no+' บอกว่าไม่ใช่แบบนี้':'';if(bad>=0)env.sfx('creak');if(CALM&&mv>=CAP())c.end('fail')}
  c.act=m=>{if(c.over)return;let k;if(m==='calm'){calmFlip(el);msg=CALM?'ไม่จับเวลา นับแค่จำนวนครั้งที่ย้าย':'';return ui()}
    if(k=/^p(\d+)$/.exec(m)){sel=sel===+k[1]?-1:+k[1];msg=sel<0?'':'ให้'+q().p[sel].n+TX.go;env.sfx('click')}
    else if(k=/^b(\d+)$/.exec(m)){const b=+k[1],i=at.indexOf(b);if(sel>=0&&i!==sel)put(sel,b);else if(sel>=0)sel=-1;else if(i>=0){sel=i;msg='ย้าย'+q().p[i].n+TX.mv}else msg='เลือกคนก่อน'}
    if(!c.over){board();ui()}};
  let k=0;c.loop(dt=>{if(!CALM){left-=dt;if(left<=0){left=0;ui();return c.end('fail')}}if(++k%10===0)ui()});board();ui();
  c.state=()=>({type:'berth',rd,of:RD.length,at:at.slice(),sel,mv,left:Math.round(left),calm:CALM,over:c.over,sols:RD.map(r=>brSolve(r,1).length)});
  c.solve=stay=>{let z=0;while(!c.over&&z++<9){const w=brSolve(q());sel=-1;const r=rd;w.forEach((b,i)=>{if(!c.over&&rd===r&&at[i]!==b){c.act('p'+i);c.act('b'+b)}})}if(!stay)c.ok()};
  c.fail=stay=>{if(!c.over)c.end('fail');if(!stay)c.ok()};return c}

// ---------- ข้ามตู้: ก้าวข้ามรอยต่อระหว่างตู้ตอนแผ่นเหล็กสองข้างเสมอกัน ----------
// cfg {n จำนวนรอยต่อ, time, miss, car:[ชื่อตู้ที่จะไปถึง..], step, kind, dark:1 มืดเหลือโคมดวงเดียว} ช่วงที่ก้าวได้คำนวณจาก gapAt(รอยต่อ, เวลา) (tests/s32.js ตรวจว่าทุกรอยต่อมีช่วงก้าวได้ยาวพอ)
const GW=8.5,GG=30;
// สุ่มใหม่จนกว่าจะมีช่วงก้าวได้ยาวตั้งแต่ GN มิลลิวินาที อย่างน้อยสี่ครั้งใน 14 วินาทีแรก ไม่ให้มีรอยต่อที่รอนานหรือกดไม่ทัน
const gapWin=(o,need)=>{let r=0,n=0,hit=0;for(let t=0;t<14000;t+=20){if(gapAt(o,t).ok){r+=20;if(r>=need&&!hit){n++;hit=1}}else{r=0;hit=0}}return n};
function gapMake(R,i,L){const need=[300,260,230][Math.min(2,L)]||230;let o=null,best=null,bn=-1;for(let k=0;k<40;k++){o=gapRaw(R,i,L);const n=gapWin(o,need);if(n>=4)return o;if(n>bn){bn=n;best=o}}return best}
function gapRaw(R,i,L){const q=1+i*.09+L*.07;return {a:15+i*1.6,t1:(2350+R()*300)/q,p1:R()*6.28,b:5.5+i*.6,t2:(1310+R()*220)/q,p2:R()*6.28,g:13,h:11+i,t3:(3100+R()*500)/q,p3:R()*6.28,rt:5200+R()*900,r0:1500+R()*1700,rl:900}}
function gapAt(o,t){const dy=o.a*Math.sin(t/o.t1*6.283+o.p1)+o.b*Math.sin(t/o.t2*6.283+o.p2),gx=o.g+o.h*(1+Math.sin(t/o.t3*6.283+o.p3)),z=(t+o.r0)%o.rt,red=z<o.rl;return {dy,gx,red,soon:z>o.rt-500,ok:Math.abs(dy)<=GW&&gx<=GG&&!red}}
function gap(el,sp,env){const R=rng(sp.seed),L=sp.lvl,cf=sp.cfg||{},N=(cf.n||4)+(L>=2?1:0),total=((cf.time||50)-3*L)*1000,MAX=Math.max(2,(cf.miss||3)),W=320,H=196,CAR=cf.car||[];
  const Q=Array.from({length:N},(_,i)=>gapMake(R,i,L));let i=0,left=total,miss=0,msg='',t=0,hop=null,slip=null,ph=0;const c=base(el,sp,env);
  shell(el,sp,`${calmBtn()}<div class="mgt"></div><canvas class="mgcv" aria-label="รอยต่อระหว่างตู้"></canvas><p class="mgmsg" aria-live="polite"></p><div class="btns"><button class="act primary mgbig" data-m="go">${esc(cf.step||'ก้าวข้าม')}</button></div>`);
  const cv=el.querySelector('.mgcv'),g=hidpi(cv,W,H),tb=el.querySelector('.mgt'),mm=el.querySelector('.mgmsg');
  const T=()=>t*(CALM?.62:1);
  function car(x,y,dir,near){g.save();g.translate(x,y);g.scale(dir,1);// ผนังท้ายตู้ แผ่นเหล็ก ราวจับ
    const G=g.createLinearGradient(-170,0,0,0);G.addColorStop(0,'#241612');G.addColorStop(.8,'#4a2a20');G.addColorStop(1,'#38201a');g.fillStyle=G;g.fillRect(-180,-112,166,118);
    g.fillStyle='#140d0c';g.fillRect(-66,-92,40,92);g.fillStyle='rgba(255,196,120,.55)';g.fillRect(-60,-86,28,34);g.fillStyle='rgba(255,226,170,.8)';g.fillRect(-56,-82,9,26);
    for(let k=0;k<7;k++){g.fillStyle='rgba(0,0,0,.22)';g.fillRect(-176+k*16,-108,2,112)}g.fillStyle='#5d3a2c';g.fillRect(-180,-116,170,6);
    g.fillStyle='#8a8478';g.fillRect(-34,0,34,5);g.fillStyle='#b9b2a2';g.fillRect(-34,0,34,1.6);for(let k=0;k<6;k++){g.fillStyle='rgba(30,26,22,.7)';g.fillRect(-31+k*5.4,2,3,1.4)}
    g.fillStyle='#322a26';g.fillRect(-150,6,130,9);g.fillStyle='#c9a15a';g.fillRect(-14,-58,2.6,58);g.fillRect(-14,-58,9,2.6);g.restore()}
  function man(x,y,k,fall){g.save();g.translate(x,y);if(fall)g.rotate(.35*Math.sin(fall*3.14));const s=Math.sin(k*6.28);g.lineCap='round';g.strokeStyle='#161d28';g.lineWidth=5.4;
    g.beginPath();g.moveTo(0,-17);g.lineTo(-3-5*s,0);g.moveTo(0,-17);g.lineTo(3+7*s,-Math.abs(s)*4);g.stroke();
    g.fillStyle='#7d2f2c';g.beginPath();g.ellipse(0,-26,6.6,11,0,0,7);g.fill();g.fillStyle='#e8ddc6';g.fillRect(-1.2,-36,2.6,16);g.strokeStyle='#6a2826';g.lineWidth=4;g.beginPath();g.moveTo(3,-32);g.lineTo(11,-25);g.stroke();
    g.fillStyle='#c8966e';g.beginPath();g.arc(1,-41,5.2,0,7);g.fill();g.fillStyle='#1c1a22';g.beginPath();g.arc(.4,-43,5.6,3.1,6.3);g.fill();
    g.fillStyle='#ffe2a0';g.beginPath();g.arc(13,-23,3,0,7);g.fill();const G=g.createRadialGradient(13,-23,2,13,-23,70);G.addColorStop(0,'rgba(255,208,128,.42)');G.addColorStop(1,'rgba(255,208,128,0)');g.fillStyle=G;g.beginPath();g.arc(13,-23,70,0,7);g.fill();g.restore()}
  function draw(){const o=Q[Math.min(i,N-1)],s=gapAt(o,T()),by=128,lx=W/2-s.gx/2,rx=W/2+s.gx/2,wob=Math.sin(ph/410)*1.1;g.clearRect(0,0,W,H);
    const b=g.createLinearGradient(0,0,0,H);b.addColorStop(0,cf.dark?'#07090d':'#0c1420');b.addColorStop(1,'#030406');g.fillStyle=b;g.fillRect(0,0,W,H);
    // ผนังอุโมงค์หรือเงาไม้วิ่งผ่าน หมอนรางใต้รอยต่อ
    for(let k=0;k<9;k++){const x=((k*46-ph*.34)%414+414)%414-40;g.fillStyle=cf.dark?'rgba(92,84,76,.20)':'rgba(60,84,96,.22)';g.fillRect(x,8+(k*37%30),24,46+(k*23%30))}
    for(let k=0;k<12;k++){const x=((k*34-ph*.62)%408+408)%408-30;g.fillStyle='#2a211a';g.fillRect(x,176,20,7);g.fillStyle='rgba(255,210,150,.07)';g.fillRect(x,176,20,1.4)}
    g.fillStyle='#6d7278';g.fillRect(0,171,W,3);g.fillStyle='rgba(255,220,170,.3)';g.fillRect(0,171,W,1);
    g.strokeStyle='#4b4a4e';g.lineWidth=6;g.beginPath();g.moveTo(lx-30,by+22);g.quadraticCurveTo(W/2,by+30+s.dy*.3,rx+30,by+22+s.dy);g.stroke();g.fillStyle='#6b6a70';g.fillRect(W/2-8,by+19+s.dy*.5,16,10);
    car(lx,by+wob,1);car(rx,by+wob+s.dy,-1);
    // ไฟแดงบนราว
    const on=s.red;[[lx-9,by-62+wob],[rx+9,by-62+wob+s.dy]].forEach(([x,y])=>{g.fillStyle=on?'#ff5a48':s.soon?'#8a4a30':'#3a2320';g.beginPath();g.arc(x,y,4.4,0,7);g.fill();if(on){const G=g.createRadialGradient(x,y,2,x,y,46);G.addColorStop(0,'rgba(255,80,60,.5)');G.addColorStop(1,'rgba(255,80,60,0)');g.fillStyle=G;g.beginPath();g.arc(x,y,46,0,7);g.fill()}});
    if(s.ok){g.strokeStyle='rgba(150,226,170,.9)';g.lineWidth=2.4;g.beginPath();g.moveTo(lx-32,by-3+wob);g.lineTo(lx,by-3+wob);g.moveTo(rx,by-3+wob+s.dy);g.lineTo(rx+32,by-3+wob+s.dy);g.stroke()}
    let mx=lx-24,my=by+wob,k=0,f=0;if(hop){const z=Math.min(1,(ph-hop)/330);mx=lx-24+z*(s.gx+50);my=by+wob+s.dy*z-Math.sin(z*3.14)*15;k=z;if(z>=1){hop=null;t+=700;i++;if(i>=N){ui();c.end('win');mx=lx-24}else{msg=CAR[i-1]?'ถึง'+CAR[i-1]:'';ui()}}}
    if(slip){const z=(ph-slip)/520;if(z>=1)slip=null;else{f=z;mx+=Math.sin(z*3.14)*8;my+=Math.sin(z*3.14)*5}}
    if(!c.over||c.over==='win')man(mx,my,k,f)}
  function ui(){const s=Math.max(0,Math.ceil(left/1000/TS()));tb.innerHTML=timerBar(CALM?MAX-miss:left,CALM?MAX:total,'รอยต่อที่ '+Math.min(i+1,N)+'/'+N+' · เสียหลัก '+miss+'/'+MAX+(CALM?'':' · '+s+' วินาที'));mm.textContent=msg}
  function step(){if(c.over||hop||slip)return;const s=gapAt(Q[i],T());if(s.ok){hop=ph;msg='';env.sfx('steps')}else{miss++;slip=ph;env.sfx('bad');msg=s.red?'ไฟแดงติด รถกำลังกระตุก จับราวไว้ก่อน':Math.abs(s.dy)>GW?(s.dy>0?'แผ่นฝั่งโน้นต่ำไป เท้าคุณควานหาไม่เจอ':'แผ่นฝั่งโน้นสูงไป คุณสะดุดขอบ'):'ช่องกว้างไป คุณดึงเท้ากลับทัน';if(miss>=MAX){ui();return c.end('fail')}}ui()}
  c.act=m=>{if(c.over)return;if(m==='calm'){calmFlip(el);msg=CALM?'ไม่จับเวลา รถวิ่งช้าลง นับแค่ครั้งที่เสียหลัก':'';return ui()}if(m==='go')step()};
  let k=0;c.loop(dt=>{ph+=dt/TS();if(!hop&&!slip)t+=dt/TS();if(!CALM){left-=dt;if(left<=0){left=0;ui();return c.end('fail')}}draw();if(++k%10===0)ui()});draw();ui();
  c.state=()=>({type:'gap',i,of:N,miss,max:MAX,ok:i<N&&gapAt(Q[i],T()).ok,hop:!!hop,left:Math.round(left),calm:CALM,over:c.over});
  c.solve=stay=>{let z=0;hop=slip=null;while(i<N&&z++<9){let w=0;while(!gapAt(Q[i],T()).ok&&w++<4000)t+=16;i++;t+=700}ui();if(!c.over)c.end('win');if(!stay)c.ok()};
  c.fail=stay=>{if(!c.over)c.end('fail');if(!stay)c.ok()};return c}
// ---------- หน้าเดียวกัน: เทียบรูปในบัตรกับคนที่เปลี่ยนทรงผม แว่น หนวดแล้ว ----------
// cfg {n จำนวนใบ, time, miss, last:1 ใบสุดท้ายไม่มีใครเหมือน, nos:[เลขใบ]} ของที่เปลี่ยนไม่ได้ h=[หู,คิ้ว,จมูก,ไฝ,คาง] ตัวหลอกต่างจากรูปอย่างน้อยหนึ่งอย่าง (ระดับต่ำสุดสองอย่าง) (tests/s33.js ตรวจ)
const FW=['หู','คิ้ว','จมูก','ไฝ','คาง'],FNV=[3,3,3,4,3];
function faceMake(R,i,n,L,last){const p=k=>R()*k|0,h=FNV.map(p),same=a=>a.every((v,j)=>v===h[j]),none=!!last&&i===n-1,wear=()=>({hair:p(6),hc:p(4),gl:p(3)?0:1+p(2),mu:p(3)?0:1+p(2),sh:p(5)}),photo=wear();photo.gl=0;
  const alt=()=>{const a=h.slice(),k=L>=1&&i>1?1:2,o=shuffle([0,1,2,3,4],R).slice(0,k);o.forEach(j=>{a[j]=(a[j]+1+p(FNV[j]-1))%FNV[j]});return a};
  const f=[],key=x=>x.h.join();if(!none)f.push({h:h.slice(),w:(()=>{let w,z=0;do{w=wear()}while(z++<30&&(w.hair===photo.hair||!(w.gl||w.mu)));return w})(),ok:1});
  let z=0;while(f.length<4&&z++<300){const a=alt(),w=wear();if(f.filter(x=>!x.ok).length===0)w.hair=photo.hair;const x={h:a,w,ok:0};if(!same(a)&&!f.some(y=>key(y)===key(x)))f.push(x)}
  shuffle(f,R);return {h,photo,sk:p(4),f,ans:f.findIndex(x=>x.ok)}}
function faceSvg(h,w,sk,o){const S=['#d9a980','#c8936a','#b57f58','#e2b691'][sk],D=['#b5835c','#a4704b','#8f5f3e','#c08f69'][sk],H=['#241c1f','#46301f','#5e595c','#6b3626'][w.hc],C=['#7d3c3a','#35566b','#5a6b44','#6a5a86','#8a7448'][w.sh],[er,br,no,mo,ja]=h;
  const jaw=['M26 44C26 74 36 86 50 86C64 86 74 74 74 44Z','M26 44L27 68L38 84H62L73 68L74 44Z','M28 44C28 70 40 95 50 95C60 95 72 70 72 44Z'][ja];
  const ear=x=>{const d=x<50?-1:1;return [`<ellipse cx="${x}" cy="53" rx="5" ry="8" fill="${S}"/><ellipse cx="${x}" cy="53" rx="2.4" ry="4.6" fill="${D}"/>`,`<path d="M${x-d*3} 61Q${x+d*5} 60 ${x+d*6.5} 43Q${x+d*2} 42 ${x-d*3} 46Z" fill="${S}"/><path d="M${x-d} 57Q${x+d*3} 55 ${x+d*4.4} 46Q${x+d} 46 ${x-d} 49Z" fill="${D}"/>`,`<ellipse cx="${x+d}" cy="51" rx="6" ry="8" fill="${S}"/><circle cx="${x+d*2}" cy="63" r="5.4" fill="${S}"/><ellipse cx="${x+d}" cy="51" rx="2.6" ry="4.6" fill="${D}"/>`][er]};
  const brow=x=>{const d=x<50?1:-1;return [`<path d="M${x-d*8} 46Q${x} 37 ${x+d*8} 45" stroke-width="2.4"/>`,`<path d="M${x-d*8} 42.5H${x+d*8}" stroke-width="5"/>`,`<path d="M${x-d*8} 39L${x+d*8} 46" stroke-width="3"/>`][br]};
  const nose=[`<path d="M50 50V65Q50 67 47 66" fill="none" stroke="${D}" stroke-width="2.6" stroke-linecap="round"/>`,`<path d="M50 52V60M42 66Q50 72 58 66" fill="none" stroke="${D}" stroke-width="3" stroke-linecap="round"/><circle cx="43" cy="64.5" r="2.6" fill="${D}"/><circle cx="57" cy="64.5" r="2.6" fill="${D}"/>`,`<path d="M49 48Q59 58 56 66Q51 71 46 66" fill="none" stroke="${D}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`][no];
  const mole=mo?`<circle cx="${[0,33,63,57][mo]}" cy="${[0,63,60,82][mo]}" r="2.5" fill="#2a1712"/>`:'';
  const hb=['','',`<path d="M20 46Q18 14 50 14Q82 14 80 46L84 88H70V44H30V88H16Z" fill="${H}"/>`,'',`<path d="M22 46Q20 16 50 16Q80 16 78 46L79 66H70V44H30V66H21Z" fill="${H}"/>`,''][w.hair]||'';
  const hf=[`<path d="M25 46Q22 18 50 17Q78 18 75 46Q70 30 56 29Q38 30 25 46Z" fill="${H}"/>`,`<path d="M26 40Q28 20 50 20Q72 20 74 40Q64 31 50 31Q36 31 26 40Z" fill="${H}" opacity=".75"/>`,`<path d="M25 46Q24 18 50 18Q76 18 75 46Q70 32 50 26Q30 32 25 46Z" fill="${H}"/>`,`<circle cx="50" cy="13" r="8.5" fill="${H}"/><path d="M26 42Q26 19 50 19Q74 19 74 42Q64 28 50 28Q36 28 26 42Z" fill="${H}"/>`,`<path d="M25 44Q26 17 50 17Q74 17 75 44L72 35H28Z" fill="${H}"/>`,`<path d="M23 35Q24 11 50 11Q76 11 77 35Q50 27 23 35Z" fill="${C}"/><path d="M22 34Q50 25 85 36L83 39Q50 30 22 37Z" fill="${C}" opacity=".8"/>`][w.hair];
  const gl=w.gl?`<g fill="rgba(220,235,240,.16)" stroke="${w.gl===1?'#17191c':'#b08a3c'}" stroke-width="2">${w.gl===1?'<rect x="31" y="46" width="16" height="11" rx="2"/><rect x="53" y="46" width="16" height="11" rx="2"/>':'<circle cx="39" cy="52" r="7.4"/><circle cx="61" cy="52" r="7.4"/>'}<path d="M46.6 51H53.4"/></g>`:'';
  const mu=w.mu===1?`<path d="M39 74Q50 66 61 74Q50 73 39 74Z" fill="${H}" stroke="${H}" stroke-width="1.6"/>`:w.mu===2?`<path d="M43 73.5H57" stroke="${H}" stroke-width="2.6"/>`:'';
  return `<svg viewBox="13 3 74 96" aria-hidden="true">${o&&o.bg?`<rect x="8" width="84" height="104" fill="${o.bg}"/>`:''}${hb}<path d="M10 112Q14 94 40 91H60Q86 94 90 112Z" fill="${C}"/><path d="M42 80H58V93Q50 99 42 93Z" fill="${D}"/>${ear(26)}${ear(74)}<path d="${jaw}" fill="${S}"/><path d="M27 46Q28 24 50 24Q72 24 73 46Z" fill="${S}"/><g class="fce">${[39,61].map(x=>`<ellipse cx="${x}" cy="52" rx="3.1" ry="3.4" fill="#1b1416"/><circle cx="${x+1}" cy="51" r="1" fill="#fff"/>`).join('')}</g><g fill="none" stroke="${H}" stroke-linecap="round">${brow(39)}${brow(61)}</g>${nose}<path d="M43 77Q50 79.5 57 77" fill="none" stroke="#8a4238" stroke-width="2.4" stroke-linecap="round"/>${hf}${mole}${gl}${mu}</svg>`}
function face(el,sp,env){const R=rng(sp.seed),L=sp.lvl,cf=sp.cfg||{},N=cf.n||5,total=((cf.time||75)-6*L)*1000,MAX=Math.max(2,cf.miss||3),NO=cf.nos||[];
  const Q=Array.from({length:N},(_,i)=>faceMake(R,i,N,L,cf.last));let rd=0,left=total,miss=0,msg='',out=[];const c=base(el,sp,env),q=()=>Q[Math.min(rd,N-1)];
  shell(el,sp,`${calmBtn()}<div class="mgt"></div><div class="fcb"></div><p class="mgmsg" aria-live="polite"></p>`);
  const tb=el.querySelector('.mgt'),bd=el.querySelector('.fcb'),mm=el.querySelector('.mgmsg');
  function tick(){const s=Math.max(0,Math.ceil(left/1000/TS()));tb.innerHTML=timerBar(CALM?MAX-miss:left,CALM?MAX:total,'ใบที่ '+Math.min(rd+1,N)+' จาก '+N+' · ทักผิด '+miss+'/'+MAX+(CALM?'':' · '+s+' วินาที'))}
  function ui(){const o=q();tick();mm.textContent=msg;bd.innerHTML=`<div class="fcc"><div class="fcp">${faceSvg(o.h,o.photo,o.sk,{bg:'#9db4c0'})}</div><p><b>บัตรใบที่ ${NO[rd]||rd+1}</b>เปลี่ยนไม่ได้<br>${FW.join(' ')}<br><em>เปลี่ยนได้ ผม แว่น หนวด เสื้อ</em></p></div><div class="fcg">${o.f.map((x,k)=>`<button class="fcf" data-m="f${k}" ${out.includes(k)?'disabled':''} aria-label="ผู้โดยสารคนที่ ${k+1}" style="--d:${-k*1.7}s">${faceSvg(x.h,x.w,o.sk)}</button>`).join('')}</div><button class="act" data-m="none" style="width:100%;margin-top:8px">ไม่มีใครเหมือนใบนี้เลย</button>`}
  function next(t){msg=t;out=[];rd++;env.sfx('clue');if(rd>=N){tick();return c.end('win')}ui()}
  function bad(t){miss++;msg=t;env.sfx('bad');if(miss>=MAX){tick();return c.end('fail')}ui()}
  c.act=m=>{if(c.over)return;if(m==='calm'){calmFlip(el);msg=CALM?'ไม่จับเวลา นับแค่ครั้งที่ทักผิด':'';return ui()}const o=q();
    if(m==='none')return o.ans<0?next('ไม่มีใครเหมือนใบนี้'):bad('มีหนึ่งคนที่ใช่ ลองมองข้ามผมกับแว่นไป');
    if(m[0]==='f'){const k=+m[1],x=o.f[k];if(!x||out.includes(k))return;if(k===o.ans)return next('ใช่คนนี้ '+['เขารีบหันหน้าหนี','เขายิ้มมุมปากนิดเดียว','เขาดึงผ้าห่มขึ้นมาบังหน้า','เขาพยักหน้าให้คุณเบามาก'][rd%4]);out.push(k);bad(FW[x.h.findIndex((v,j)=>v!==o.h[j])]+'ไม่เหมือนในรูป')}};
  let k=0;c.loop(dt=>{if(CALM)return;left-=dt;if(left<=0){left=0;tick();return c.end('fail')}if(++k%12===0)tick()});ui();
  c.state=()=>({type:'face',rd,of:N,miss,max:MAX,ans:q().ans,left:Math.round(left),calm:CALM,over:c.over,key:Q.map(o=>o.h.join('')).join('-')});
  c.solve=stay=>{let z=0;while(!c.over&&z++<20){const a=q().ans;c.act(a<0?'none':'f'+a)}if(!stay)c.ok()};
  c.fail=stay=>{if(!c.over)c.end('fail');if(!stay)c.ok()};return c}
// ---------- เทียบเทก: ภาพสองเทกซ้อนกัน แตะของที่ไม่ต่อ เว้นของที่มีคนสั่งเปลี่ยน ----------
// cfg {n จำนวนคู่, time, miss, lab:[['เทก 1','เทก 2'],…]} takeMake คืน {a,b:[ค่าของแต่ละชิ้น],er:[ชิ้นที่ไม่ต่อ],od:[ชิ้นที่มีคนสั่ง]} er กับ od ไม่ซ้ำกันเสมอ (tests/s34.js ตรวจ)
// ชิ้น: [ชื่อ, x, y, จำนวนแบบ] พิกัดกลางในภาพ 320x196 พื้นที่แตะ 50x46 ไม่ทับกัน
const TKN=[['ผ้าม่านหน้าต่าง',30,27,3],['กรอบรูป',98,27,3],['โคมไฟ',160,27,3],['ถุงน้ำเกลือ',286,44,3],['หมอน',42,92,3],['ผมของคนนอน',96,88,3],['มือที่ห้อยลงมา',154,122,3],['ชายผ้าคลุม',208,92,3],['ปลายเท้า',262,94,3],['แก้วบนโต๊ะ',30,142,3],['ล้อเตียง',98,166,3],['รองเท้าใต้เตียง',204,168,3]];
function takeMake(R,i,L){const a=TKN.map(t=>R()*t[3]|0),b=a.slice(),o=shuffle(TKN.map((_,k)=>k),R),e=2+(i>0||L>0?1:0)+(i>2?1:0),d=1+(i>0?1:0)+(L>1?1:0),er=o.slice(0,e),od=o.slice(e,e+d);er.concat(od).forEach(k=>{b[k]=(a[k]+1+(R()*(TKN[k][3]-1)|0))%TKN[k][3]});return {a,b,er,od}}
function takeSvg(v,lab,warm){const [cu,fr,la,iv,pi,ha,hd,sh,ft,cp,wh,sl]=v,W=warm?'#3d5550':'#36504e',ink='#14201f',sk='#c9b8a4';let z='';
  for(let x=0;x<=320;x+=40)for(let y=0;y<3;y++)z+=`<rect x="${x+(y%2)*20-20}" y="${66+y*22}" width="39" height="21" fill="#fff" opacity="${.03+((x*7+y*13)%5)*.008}"/>`;
  // หน้าต่างกับม่าน
  z+=`<rect x="8" y="6" width="44" height="44" fill="#0e1c30" stroke="#8fa39a" stroke-width="2"/><g stroke="#a8c4e8" stroke-width="1" opacity=".7" class="tkr">${[14,24,35,45].map((x,k)=>`<path d="M${x} ${8+k*3}v7M${x-3} ${27+k*2}v7"/>`).join('')}</g>`+[`<path d="M8 6H22Q17 28 20 50H8ZM52 6H38Q43 28 40 50H52Z" fill="#9a4a44"/>`,`<path d="M8 6H34Q26 28 32 50H8Z" fill="#9a4a44"/>`,`<path d="M8 6H52V20Q41 25 30 20Q19 25 8 20Z" fill="#9a4a44"/>`][cu];
  z+=`<g transform="rotate(${[0,13,0][fr]} 98 10)"><path d="M98 6L86 15M98 6L110 15" stroke="${ink}" stroke-width="1.4"/><rect x="${fr===2?86:78}" y="${fr===2?13:15}" width="${fr===2?24:40}" height="${fr===2?34:27}" fill="#c8b48a" stroke="#4a3322" stroke-width="3"/><path d="${fr===2?'M89 42L98 28L107 42Z':'M82 38L93 24L101 33L106 28L114 38Z'}" fill="#5a7a6a"/></g>`;
  z+=`<g class="tkl"><path d="M160 0V${[16,16,28][la]}" stroke="${ink}" stroke-width="1.6"/><path d="M${la===2?148:143} ${[30,30,40][la]}Q160 ${[8,8,20][la]} ${la===2?172:177} ${[30,30,40][la]}Z" fill="${la===1?'#a8483a':'#3f6b5c'}"/><circle cx="160" cy="${[31,31,41][la]}" r="4.4" fill="#ffe0a0"/><circle cx="160" cy="${[31,31,41][la]}" r="24" fill="#ffd890" opacity=".13"/></g>`;
  // เสาน้ำเกลือ
  z+=`<path d="M286 14V176M274 176H298M273 14H299" stroke="#a9b4b2" stroke-width="2.4" fill="none"/>`+(iv===0?'<rect x="268" y="18" width="14" height="24" rx="4" fill="#cfe4e4" opacity=".85"/>':iv===1?'<rect x="268" y="18" width="14" height="24" rx="4" fill="#cfe4e4" opacity=".85"/><rect x="291" y="18" width="14" height="24" rx="4" fill="#cfe4e4" opacity=".85"/>':'<rect x="291" y="18" width="14" height="24" rx="4" fill="#c8584a" opacity=".9"/>')+`<circle class="tkd" cx="${iv===2?298:275}" cy="46" r="1.8" fill="${iv===2?'#c8584a':'#cfe4e4'}"/>`;
  // เตียง ขา ล้อ
  z+=`<path d="M28 116H292" stroke="#b9c2c0" stroke-width="5"/><path d="M58 118L240 158M240 118L58 158M58 158H98M58 118V160M240 118V160" stroke="#7f8c8a" stroke-width="2.6"/><path d="M98 118V158" stroke="#7f8c8a" stroke-width="2.6"/><circle cx="240" cy="166" r="7" fill="#1b2120" stroke="#8a9492" stroke-width="2"/>`+[`<circle cx="98" cy="167" r="8" fill="#1b2120" stroke="#8a9492" stroke-width="2.4"/>`,`<circle cx="98" cy="167" r="8" fill="#c23a2c" stroke="#8a9492" stroke-width="2.4"/>`,`<circle cx="98" cy="167" r="8" fill="#1b2120" stroke="#8a9492" stroke-width="2.4"/><path d="M106 160l9 6l-4 5z" fill="#e8b03a"/>`][wh]+`<circle cx="98" cy="167" r="2.4" fill="#d5dcda"/>`;
  // หมอน หัว ผม
  z+=[`<rect x="20" y="96" width="56" height="17" rx="8" fill="#e6e2d2"/>`,`<rect x="22" y="80" width="50" height="17" rx="8" fill="#d8d3c0"/><rect x="20" y="96" width="56" height="17" rx="8" fill="#e6e2d2"/>`,`<rect x="20" y="96" width="56" height="17" rx="8" fill="#e6e2d2"/><path d="M32 96V113M42 96V113M52 96V113M62 96V113" stroke="#5a86b0" stroke-width="3"/>`][pi];
  z+=`<g class="tkb"><ellipse cx="94" cy="98" rx="17" ry="13.5" fill="${sk}"/><path d="M101 90q4 -5 5 -1" fill="none" stroke="#7a6654" stroke-width="1.6"/><path d="M99 94h6" stroke="#4a3a30" stroke-width="1.8"/>`+[`<path d="M77 100Q74 82 92 83Q98 84 97 88Q86 88 84 108Q78 106 77 100Z" fill="#1e1716"/>`,`<path d="M77 100Q74 82 92 83Q98 84 97 88Q86 88 86 108Q83 124 74 130Q70 112 77 100Z" fill="#1e1716"/>`,`<path d="M77 100Q74 82 92 83Q98 84 97 88Q86 88 84 108Q78 106 77 100Z" fill="#a9a49a"/>`][ha];
  // ตัวกับผ้าคลุม
  z+=`<path d="M108 114Q112 86 136 88Q180 80 206 92L238 98V114Z" fill="#dfe4dc"/><path d="M120 100Q150 92 188 98M140 108Q170 102 210 106" stroke="#b5beb6" stroke-width="1.8" fill="none"/>`+[`<path d="M184 90Q200 88 238 98V114H184Z" fill="#dfe4dc"/>`,`<path d="M182 90Q200 88 238 98V114Q234 138 224 132Q214 142 204 131Q194 140 184 128Z" fill="#dfe4dc"/><path d="M196 114v14M212 114v18M226 114v14" stroke="#b5beb6" stroke-width="1.6"/>`,`<path d="M182 90Q200 88 238 98V114H182Z" fill="#7fa08c"/><path d="M190 94v18M202 93v20M214 95v18M226 97v16" stroke="#5c7a68" stroke-width="1.6"/>`][sh]+`</g>`;
  // ปลายเท้า
  z+=[`<path d="M238 100Q246 82 252 84Q258 88 252 112H238Z" fill="${sk}"/><path d="M252 104Q262 80 269 84Q274 90 264 112H250Z" fill="${sk}"/>`,`<path d="M238 104Q258 90 268 96Q272 102 262 108L238 113Z" fill="${sk}"/><path d="M238 100Q250 84 260 88Q264 94 252 102Z" fill="${sk}"/>`,`<path d="M238 100Q246 82 252 84Q258 88 252 112H238Z" fill="#46608a"/><path d="M252 104Q262 80 269 84Q274 90 264 112H250Z" fill="#46608a"/>`][ft]+`<path d="M264 96L276 108" stroke="#8a7450" stroke-width="1.4"/><rect x="272" y="105" width="13" height="9" fill="#d8c48c" transform="rotate(14 278 109)"/>`;
  // มือ
  z+=`<path d="M146 108Q152 104 160 108L159 130H149Z" fill="${sk}"/><path d="M149 129Q147 142 151 145M153 130V147M157 130Q159 141 157 145" stroke="${sk}" stroke-width="3.4" stroke-linecap="round" fill="none"/>`+['',`<rect x="147" y="121" width="14" height="5" fill="#1b1d20"/><circle cx="154" cy="123.5" r="4.6" fill="#d8dcd8" stroke="#1b1d20" stroke-width="1.4"/>`,`<rect x="147.5" y="122" width="13" height="4" fill="#c8a040"/>`][hd];
  // โต๊ะกับแก้ว
  z+=`<path d="M4 158H56M10 158V188M50 158V188" stroke="#6a4c34" stroke-width="4"/>`+[`<path d="M22 134H38L36 156H24Z" fill="#cfe4e4" opacity=".55"/><path d="M22.8 141H37.2L36 156H24Z" fill="#7fb8d0"/>`,`<path d="M22 134H38L36 156H24Z" fill="#cfe4e4" opacity=".55"/><path d="M23.7 151H36.3L36 156H24Z" fill="#7fb8d0"/>`,`<path d="M20 138H36V156H20ZM36 142Q44 142 43 148Q42 153 36 152" fill="#c8553d" stroke="#c8553d" stroke-width="1"/><path d="M36 143Q42 143 41 148Q40 151 36 151" fill="none" stroke="${W}" stroke-width="2"/>`][cp];
  z+=[`<path d="M182 178q9 -8 22 -3v5h-22zM206 178q9 -8 22 -3v5h-22z" fill="#8a5a3a"/>`,`<path d="M192 178q9 -8 22 -3v5h-22z" fill="#8a5a3a"/>`,`<path d="M204 178q-9 -8 -22 -3v5h22zM206 178q9 -8 22 -3v5h-22z" fill="#8a5a3a"/>`][sl];
  return `<svg viewBox="0 0 320 196" role="img" aria-label="${esc(lab)}"><rect width="320" height="196" fill="${W}"/><rect y="62" width="320" height="70" fill="#2f5a54"/><rect y="132" width="320" height="64" fill="#26302f"/><path d="M0 62H320M0 132H320" stroke="#172322" stroke-width="2"/>${z}<g fill="#0a0f10" opacity=".8"><rect width="320" height="0"/></g></svg>`}
function take(el,sp,env){const R=rng(sp.seed),L=sp.lvl,cf=sp.cfg||{},N=cf.n||3,total=((cf.time||75)-6*L)*1000,MAX=Math.max(2,cf.miss||4),LB=cf.lab||[];
  const Q=Array.from({length:N},(_,i)=>takeMake(R,i,L));let rd=0,left=total,miss=0,msg='',hit=[],no=[];const c=base(el,sp,env),q=()=>Q[Math.min(rd,N-1)];
  shell(el,sp,`${calmBtn()}<div class="mgt"></div><div class="tkx"></div><p class="mgmsg" aria-live="polite"></p>`);
  const tb=el.querySelector('.mgt'),bd=el.querySelector('.tkx'),mm=el.querySelector('.mgmsg');
  function tick(){const s=Math.max(0,Math.ceil(left/1000/TS()));tb.innerHTML=timerBar(CALM?MAX-miss:left,CALM?MAX:total,'คู่ที่ '+Math.min(rd+1,N)+' จาก '+N+' · ทักผิด '+miss+'/'+MAX+(CALM?'':' · '+s+' วินาที'))}
  function ui(){const o=q(),lb=LB[Math.min(rd,N-1)]||['เทก '+(rd+1),'เทก '+(rd+2)];tick();mm.textContent=msg;
    bd.innerHTML=`<p class="tko"><b>ผู้กำกับสั่งเปลี่ยน</b> ${o.od.map(k=>TKN[k][0]).join(' · ')}<span>ยังไม่ต่ออีก ${o.er.length-hit.length} จุด</span></p><div class="tkf"><i>${esc(lb[0])}</i>${takeSvg(o.a,lb[0],1)}</div><div class="tkf tkn"><i>${esc(lb[1])}</i>${takeSvg(o.b,lb[1],1)}${TKN.map((t,k)=>`<button data-m="i${k}" aria-label="${t[0]}" ${hit.includes(k)||no.includes(k)?'disabled':''} class="${hit.includes(k)?'ok':no.includes(k)?'no':''}" style="left:${t[1]/3.2}%;top:${t[2]/1.96}%"></button>`).join('')}</div>`}
  c.act=m=>{if(c.over)return;if(m==='calm'){calmFlip(el);msg=CALM?'ไม่จับเวลา นับแค่ครั้งที่ทักผิด':'';return ui()}
    if(m[0]!=='i')return;const k=+m.slice(1),o=q();if(!TKN[k]||hit.includes(k)||no.includes(k))return;
    if(o.er.includes(k)){hit.push(k);env.sfx('clue');msg='จดแล้ว '+TKN[k][0]+'ไม่ต่อ';if(hit.length>=o.er.length){rd++;hit=[];no=[];if(rd>=N){tick();return c.end('win')}msg='คู่นี้ครบแล้ว ดูคู่ต่อไป'}return ui()}
    no.push(k);miss++;env.sfx('bad');msg=o.od.includes(k)?TKN[k][0]+' อันนี้ผู้กำกับสั่งเปลี่ยนเอง':TKN[k][0]+' เหมือนเดิมทั้งสองเทก';if(miss>=MAX){tick();return c.end('fail')}ui()};
  let k=0;c.loop(dt=>{if(CALM)return;left-=dt;if(left<=0){left=0;tick();return c.end('fail')}if(++k%12===0)tick()});ui();
  c.state=()=>({type:'take',rd,of:N,miss,max:MAX,found:hit.length,ans:q().er.filter(x=>!hit.includes(x)).join(),left:Math.round(left),calm:CALM,over:c.over,key:Q.map(o=>o.a.join('')+o.b.join('')).join('-')});
  c.solve=stay=>{let z=0;while(!c.over&&z++<40){const o=q(),x=o.er.find(e=>!hit.includes(e));c.act('i'+x)}if(!stay)c.ok()};
  c.fail=stay=>{if(!c.over)c.end('fail');if(!stay)c.ok()};return c}
// ---------- ตัดต่อเบื้องหลัง: ภาพกระจายกัน แตะเรียงจากเก่าไปใหม่ ด้วยของที่เปลี่ยนได้ทางเดียว ----------
// cfg {n จำนวนรอบ, time, miss} reelMake คืน {f:[ค่าของแต่ละภาพ],ord:[ลำดับที่ถูก],bad:ภาพจากวันอื่นหรือ -1,cu:[ของที่ใช้บอกเวลา]}
// ทุกคู่ที่ติดกันต่างกันอย่างน้อยหนึ่งอย่าง ลำดับที่ถูกจึงมีแบบเดียว · ภาพจากวันอื่นขัดกับภาพจริงอย่างน้อยสองภาพ เอาภาพอื่นออกแทนไม่ได้ (tests/s35.js ตรวจทุกแบบ)
const RLC=[['เทียน','เทียนสั้นลง','เทียนยาวขึ้นเอง'],['น้ำ','น้ำในแก้วลดลง','น้ำในแก้วเพิ่มขึ้นเอง'],['แก้วกระดาษ','แก้วกระดาษซ้อนสูงขึ้น','แก้วกระดาษหายไปจากกอง'],['พระจันทร์','พระจันทร์เลื่อนไปทางขวา','พระจันทร์เลื่อนกลับทางซ้าย'],['ราวกั้น','ราวกั้นถูกถอดออก','ราวกั้นที่ถอดแล้วกลับมาเอง']],RLN='กขคงจฉชซ';
const rlLe=(a,b,cu)=>cu.every(k=>a[k]<=b[k]);
function reelMake(R,i,L){const n=4+(i>0?1:0)+(L>1&&i>1?1:0),cu=i===0?[0,1,2]:i===1?[0,1,2,3]:[0,1,2,3,4],intr=i>0;
  for(let z=0;z<4000;z++){const seq=cu.map(k=>{const mx=k===4?1:3,v=[k===4?0:R()*2|0];for(let j=1;j<n;j++)v.push(Math.min(mx,v[j-1]+(R()<.42?1:0)));return v});
    let ok=1;for(let j=1;j<n&&ok;j++){const d=seq.filter(v=>v[j]>v[j-1]).length;if(!d||d>2)ok=0}if(!ok||seq.some(v=>{let s=0;for(let j=1;j<n;j++)s+=v[j]>v[j-1];return s===n-1}))continue;
    const f=Array.from({length:n},(_,j)=>{const o=[0,0,0,0,0];cu.forEach((k,x)=>{o[k]=seq[x][j]});return o});let bad=null;
    if(intr){const x=[0,0,0,0,0];cu.forEach(k=>{x[k]=R()*(k===4?2:4)|0});const cl=f.filter(g=>!rlLe(g,x,cu)&&!rlLe(x,g,cu)).length;if(cl<2)continue;bad=x}
    const all=f.map((v,j)=>({v,j})).concat(bad?[{v:bad,j:-1}]:[]);shuffle(all,R);if(all.filter(o=>o.j>=0).every((o,j)=>o.j===j))continue;
    const ord=Array(n);all.forEach((o,p)=>{if(o.j>=0)ord[o.j]=p});return {f:all.map(o=>o.v.concat(R()*3|0,R()*3|0)),ord,bad:all.findIndex(o=>o.j<0),cu}}
  return {f:[[0,0,0,0,0,0,0],[1,0,0,0,0,1,0],[1,1,0,0,0,2,1],[1,1,1,0,0,0,2]],ord:[0,1,2,3],bad:-1,cu:[0,1,2]}}
function reelSvg(v,cu,lab){const [ca,wa,cp,mo,ra,ch,sh]=v,mx=[14,24,34,44][mo];let z=`<rect width="160" height="104" fill="#2c4644"/><path d="M0 0H160V14H0Z" fill="#1d302f"/><path d="M0 74H160V104H0Z" fill="#33302a"/><path d="M0 74H160" stroke="#16211f" stroke-width="2"/>`;
  for(let x=0;x<160;x+=20)z+=`<path d="M${x} 74L${x*1.3-24} 104" stroke="#26241f" stroke-width="1"/>`;
  // หน้าต่างกับพระจันทร์
  z+=cu.includes(3)?`<rect x="6" y="18" width="46" height="26" fill="#0c1a30" stroke="#8fa39a" stroke-width="2"/><circle cx="${mx}" cy="${31-Math.abs(mo-1.5)*-1.4}" r="6" fill="#f2e6b8"/><circle cx="${mx}" cy="31" r="10" fill="#f2e6b8" opacity=".14"/><path d="M29 18V44" stroke="#8fa39a" stroke-width="1.4"/>`:`<rect x="6" y="18" width="46" height="26" fill="#5a4334" stroke="#3a2a20" stroke-width="2"/><path d="M12 24H46M12 30H40M12 36H44" stroke="#c8b48a" stroke-width="1.6" opacity=".7"/>`;
  // ประตูลิฟต์กับราวกั้น
  z+=`<rect x="62" y="14" width="42" height="60" fill="#12100e" stroke="#7d5a30" stroke-width="3"/><g stroke="#a8803f" stroke-width="1.6" fill="none">${[70,78,86,94].map(x=>`<path d="M${x} 16V73"/>`).join('')}<path d="M64 24L102 44M102 24L64 44M64 48L102 68M102 48L64 68" opacity=".6"/></g>`;
  if(cu.includes(4))z+=ra?`<g fill="#0d0c0a"><circle cx="60" cy="83" r="1.8"/><circle cx="106" cy="83" r="1.8"/></g>`:`<path d="M58 84V58M108 84V58M56 60H110M56 70H110" stroke="#e0a83a" stroke-width="3.4"/>`;
  // เก้าอี้กับคน (ไม่บอกเวลา)
  z+=`<path d="M118 66H136M120 66V86M134 66V86M136 66V46" stroke="#8a5a3a" stroke-width="3" fill="none"/>`+[``,`<g><path d="M120 64V46Q128 40 135 46V64Z" fill="${['#7a4a5a','#4a6a8a','#6a7a4a'][sh]}"/><circle cx="128" cy="37" r="6.6" fill="#c9b8a4"/><path d="M121 37Q121 28 129 29Q136 30 135 37Q130 33 121 37Z" fill="#1e1716"/><path d="M121 64V82M129 64V82" stroke="#2a2d38" stroke-width="5"/></g>`,`<path d="M130 45H140L143 64L136 62L129 65Z" fill="${['#a8483a','#3f6b8c','#b08a3a'][sh]}"/>`][ch];
  // ลังกับเทียน แก้วน้ำ
  z+=`<rect x="4" y="72" width="50" height="22" fill="#6a4c34" stroke="#3a2a1c" stroke-width="2"/><path d="M4 83H54" stroke="#3a2a1c" stroke-width="1.4"/>`;
  const h=[25,18,11,5][ca];z+=`<path d="M10 72h13" stroke="#b9a070" stroke-width="3"/><rect x="13" y="${71-h}" width="7" height="${h}" fill="#efe6cf"/><g class="rlf"><path d="M16.5 ${70-h}q-4 -5 0 -11q4 6 0 11z" fill="#ffc45a"/><circle cx="16.5" cy="${64-h}" r="11" fill="#ffc45a" opacity=".16"/></g>`;
  const w=[16,11,6,1.5][wa];z+=`<path d="M33 ${71-w}H47V71H33Z" fill="#7fc0dc"/><path d="M32 52V71H48V52" fill="none" stroke="#dfeeee" stroke-width="1.8"/>`;
  // แก้วกระดาษซ้อน
  for(let k=0;k<=cp;k++)z+=`<path d="M${142} ${96-k*9}h13l-2 -11h-9z" fill="${k%2?'#e6dcc4':'#f6efdc'}" stroke="#8a7450" stroke-width="1"/><path d="M143 ${91-k*9}h11" stroke="#c8553d" stroke-width="2"/>`;
  return `<svg viewBox="0 0 160 104" role="img" aria-label="ภาพ ${esc(lab)}">${z}</svg>`}
function reel(el,sp,env){const R=rng(sp.seed),L=sp.lvl,cf=sp.cfg||{},N=cf.n||3,total=((cf.time||95)-6*L)*1000,MAX=Math.max(2,cf.miss||3);
  const Q=Array.from({length:N},(_,i)=>reelMake(R,i,L));let rd=0,left=total,miss=0,msg='',pk=[];const c=base(el,sp,env),q=()=>Q[Math.min(rd,N-1)];
  shell(el,sp,`${calmBtn()}<div class="mgt"></div><div class="rlx"></div><p class="mgmsg" aria-live="polite"></p>`);
  const tb=el.querySelector('.mgt'),bd=el.querySelector('.rlx'),mm=el.querySelector('.mgmsg');
  function tick(){const s=Math.max(0,Math.ceil(left/1000/TS()));tb.innerHTML=timerBar(CALM?MAX-miss:left,CALM?MAX:total,'ม้วนที่ '+Math.min(rd+1,N)+' จาก '+N+' · ฉายผิด '+miss+'/'+MAX+(CALM?'':' · '+s+' วินาที'))}
  function ui(){const o=q(),n=o.ord.length;tick();mm.textContent=msg;
    bd.innerHTML=`<p class="tko">${o.cu.map(k=>RLC[k][1]).join(' · ')}${o.bad>=0?' <b>มีหนึ่งภาพเป็นของวันอื่น ไม่ต้องแตะ</b>':''}</p><div class="rlg">${o.f.map((v,k)=>{const p=pk.indexOf(k);return `<button data-m="i${k}" class="${p>=0?'on':''}" aria-pressed="${p>=0}" aria-label="ภาพ ${RLN[k]}${p>=0?' ลำดับที่ '+(p+1):''}">${reelSvg(v,o.cu,RLN[k])}<i>${RLN[k]}</i>${p>=0?`<b>${p+1}</b>`:''}</button>`}).join('')}</div><div class="btns" style="display:grid;grid-template-columns:1fr 2fr;gap:6px;margin-top:8px"><button class="act" data-m="clr" ${pk.length?'':'disabled'}>เรียงใหม่</button><button class="act primary" data-m="go" ${pk.length===n?'':'disabled'}>ฉาย ${pk.length}/${n}</button></div>`}
  c.act=m=>{if(c.over)return;if(m==='calm'){calmFlip(el);msg=CALM?'ไม่จับเวลา นับแค่ครั้งที่ฉายผิด':'';return ui()}
    const o=q(),n=o.ord.length;if(m==='clr'){pk=[];msg='';return ui()}
    if(m[0]==='i'){const k=+m.slice(1);if(!o.f[k])return;if(pk.includes(k))pk=pk.filter(x=>x!==k);else if(pk.length<n)pk.push(k);else msg='ครบ '+n+' ภาพแล้ว แตะภาพเดิมเพื่อเอาออก';env.sfx('click');return ui()}
    if(m!=='go'||pk.length!==n)return;
    let e=null;for(let j=1;j<n&&!e;j++){const a=o.f[pk[j-1]],b=o.f[pk[j]],k=o.cu.find(x=>a[x]>b[x]);if(k!==undefined)e=[pk[j-1],pk[j],k]}
    if(!e){rd++;pk=[];env.sfx('clue');if(rd>=N){tick();return c.end('win')}msg='ม้วนนี้เวลาเดินไปข้างหน้าอย่างเดียวแล้ว ต่อม้วนต่อไป';return ui()}
    miss++;env.sfx('bad');msg='จากภาพ '+RLN[e[0]]+' ไปภาพ '+RLN[e[1]]+' '+RLC[e[2]][2];if(miss>=MAX){tick();return c.end('fail')}ui()};
  let k=0;c.loop(dt=>{if(CALM)return;left-=dt;if(left<=0){left=0;tick();return c.end('fail')}if(++k%12===0)tick()});ui();
  c.state=()=>({type:'reel',rd,n:pk.length,of:N,miss,max:MAX,ans:q().ord.join(),bad:q().bad,left:Math.round(left),calm:CALM,over:c.over,key:Q.map(o=>o.f.map(v=>v.join('')).join('')).join('-')});
  c.solve=stay=>{let z=0;while(!c.over&&z++<20){pk=[];q().ord.forEach(k=>c.act('i'+k));c.act('go')}if(!stay)c.ok()};
  c.fail=stay=>{if(!c.over)c.end('fail');if(!stay)c.ok()};return c}
// ---------- พาแดด: แสงเข้าช่องเดียว เอียงกระจกหักแสงไปให้ถึงมุมมืดทุกมุม ----------
// cfg {n จำนวนรอบ, time} beamMake คืน {w,h,y0 แถวที่แสงเข้า,m:{ช่อง:กระจก 0 ราบ 1 / 2 \},k:[ช่องลังทึบ],t:[มุมมืด],sol:{ช่อง:ค่าที่ใช้ได้}}
// สร้างจากทางเดินแสงที่ไปถึงจริงแล้วค่อยหมุนกระจกให้ผิด จึงแก้ได้เสมอ ครบทุกมุมด้วยวิธีไหนก็ผ่าน (tests/s36.js ตรวจทุกแบบ)
const BD=[[1,0],[0,1],[-1,0],[0,-1]],bTurn=(d,m)=>m===1?[3,2,1,0][d]:m===2?[1,0,3,2][d]:d;
function beamGo(o,m){let x=0,y=o.y0,d=0;const p=[[-.5,y]],hit=[];for(let z=0;z<90;z++){if(x<0||y<0||x>=o.w||y>=o.h){p.push([x-BD[d][0]*.5,y-BD[d][1]*.5]);break}const c=y*o.w+x;
    if(o.k.includes(c)){p.push([x-BD[d][0]*.5,y-BD[d][1]*.5]);break}if(o.t.includes(c)&&!hit.includes(c))hit.push(c);if(m[c]){p.push([x,y]);d=bTurn(d,m[c])}x+=BD[d][0];y+=BD[d][1]}
  return {p,hit,ok:hit.length===o.t.length}}
// จำนวนแตะน้อยที่สุดที่ทำให้ผ่าน ลองทุกแบบ
function beamMin(o){const ks=Object.keys(o.m),n=ks.length;let best=99;for(let a=0;a<3**n;a++){const m={};let c=0,v=a;for(const k of ks){const s=v%3;v=v/3|0;m[k]=s;c+=(s-o.m[k]+3)%3}if(c<best&&beamGo(o,m).ok)best=c}return best}
function beamMake(R,i,L){const w=5,h=i>0?6:5,turns=i===0?2:i===1?3:L>0?5:4,dec=i===0?1:2;
  for(let z=0;z<6000;z++){const y0=1+(R()*(h-2)|0),used={},sol={},t=[];let x=0,y=y0,d=0,ok=1;
    for(let s=0;s<=turns&&ok;s++){const len=1+(R()*3|0)+(s===0?0:1),seg=[];for(let j=0;j<len&&ok;j++){if(x<0||y<0||x>=w||y>=h||used[y*w+x]!==undefined){ok=0;break}const c=y*w+x;used[c]=s;seg.push(c);if(j<len-1){x+=BD[d][0];y+=BD[d][1]}}
      if(!ok)break;const c=y*w+x;if(s<turns){sol[c]=1+(R()*2|0);if(s>0&&seg.length>1&&R()<.6)t.push(seg[0]);d=bTurn(d,sol[c]);x+=BD[d][0];y+=BD[d][1]}else t.push(c)}
    if(!ok||t.some(c=>sol[c])||t.length<(i===0?1:2)||t.length>4)continue;
    // กระจกหลอกหนึ่งบานอยู่บนทางแสง ต้องวางราบ ที่เหลืออยู่นอกทาง
    const on=Object.keys(used).map(Number).filter(c=>!sol[c]&&!t.includes(c)),off=Array.from({length:w*h},(_,c)=>c).filter(c=>used[c]===undefined);if(i>0&&!on.length||off.length<dec+2)continue;
    shuffle(on,R);shuffle(off,R);if(i>0)sol[on[0]]=0;for(let j=0;j<dec;j++)sol[off.pop()]=0;const k=off.splice(0,2+(i>0?1:0)),m={};for(const c in sol)m[c]=R()*3|0;
    const o={w,h,y0,m,k,t,sol};if(beamGo(o,m).hit.length||!beamGo(o,sol).ok)continue;const b=beamMin(o);if(b<(i===0?2:3)||b>9)continue;return o}
  const o={w:5,h:5,y0:2,m:{12:0,2:1},k:[20,24],t:[4],sol:{12:1,2:1}};return o}
function beamSvg(o,m){const g=beamGo(o,m),U=60,W=o.w*U,H=o.h*U,cx=c=>(c%o.w+.5)*U,cy=c=>((c/o.w|0)+.5)*U;let z=`<rect x="-14" width="${W+28}" height="${H}" fill="#2a2620"/>`;
  for(let c=0;c<o.w*o.h;c++){const x=c%o.w*U,y=(c/o.w|0)*U,v=(c*7+o.y0*3)%5;z+=`<rect x="${x+1}" y="${y+1}" width="${U-2}" height="${U-2}" fill="${['#3d372d','#39342b','#413a30','#3b352c','#373128'][v]}"/>`+(v===2?`<path d="M${x+12} ${y+50}l14 -9l9 5l12 -8" stroke="#29251e" stroke-width="1.6" fill="none"/>`:v===4?`<circle cx="${x+42}" cy="${y+16}" r="5" fill="#302b23"/>`:'')}
  // ช่องลมที่แดดเข้า
  z+=`<rect x="-14" y="${o.y0*U+6}" width="14" height="${U-12}" fill="#ffe9a8"/><path d="M-14 ${o.y0*U+18}h14M-14 ${o.y0*U+30}h14M-14 ${o.y0*U+42}h14" stroke="#7a6330" stroke-width="3"/>`;
  o.t.forEach(c=>{const l=g.hit.includes(c);z+=l?`<circle cx="${cx(c)}" cy="${cy(c)}" r="29" fill="#ffd970" opacity=".5"/><circle cx="${cx(c)}" cy="${cy(c)}" r="17" fill="#fff2c4" opacity=".75"/>`:`<rect x="${cx(c)-27}" y="${cy(c)-27}" width="54" height="54" rx="6" fill="#100e0b"/><rect x="${cx(c)-20}" y="${cy(c)-20}" width="40" height="40" rx="6" fill="none" stroke="#9a8a63" stroke-width="2.4" stroke-dasharray="6 5"/>`});
  o.k.forEach(c=>{const x=cx(c)-25,y=cy(c)-25;z+=`<rect x="${x+4}" y="${y+6}" width="50" height="50" fill="#15120e" opacity=".5"/><rect x="${x}" y="${y}" width="50" height="50" fill="#75563a" stroke="#3b2a1b" stroke-width="3"/><path d="M${x} ${y+17}h50M${x} ${y+33}h50M${x+6} ${y+46}L${x+44} ${y+4}" stroke="#3b2a1b" stroke-width="3"/>`});
  const pt=g.p.map(([x,y])=>((x+.5)*U).toFixed(0)+','+((y+.5)*U).toFixed(0)).join(' ');z+=`<g class="bmr" fill="none" stroke-linejoin="round" stroke-linecap="round"><polyline points="${pt}" stroke="#ffcf5a" stroke-width="22" opacity=".2"/><polyline points="${pt}" stroke="#ffdc7e" stroke-width="11" opacity=".55"/><polyline points="${pt}" stroke="#fffbe6" stroke-width="4"/></g>`;
  for(const c in m){const x=cx(+c),y=cy(+c),s=m[c];z+=`<ellipse cx="${x+2}" cy="${y+5}" rx="22" ry="19" fill="#0f0d0a" opacity=".45"/>`+(s?`<g transform="translate(${x} ${y}) rotate(${s===1?-45:45})"><rect x="-26" y="-6.5" width="52" height="13" rx="3" fill="#5d3f26" stroke="#2b1c10" stroke-width="1.6"/><rect x="-23" y="-4" width="46" height="8" fill="#cfeaf2"/><path d="M-17 2L-9 -3M-2 3L8 -3" stroke="#fff" stroke-width="2"/></g>`:`<rect x="${x-20}" y="${y-20}" width="40" height="40" rx="5" fill="none" stroke="#8a6440" stroke-width="5"/><rect x="${x-15}" y="${y-15}" width="30" height="30" fill="#8fb4c0" opacity=".28"/>`)}
  return `<svg viewBox="-14 0 ${W+28} ${H}" aria-hidden="true">${z}</svg>`}
function beam(el,sp,env){const R=rng(sp.seed),L=sp.lvl,cf=sp.cfg||{},N=cf.n||3,total=((cf.time||95)-7*L)*1000,MAX=60;const Q=Array.from({length:N},(_,i)=>beamMake(R,i,L));
  let rd=0,left=total,tap=0,msg='',hold=0,m={...Q[0].m};const c=base(el,sp,env),q=()=>Q[Math.min(rd,N-1)],MN=['วางราบ แสงผ่าน','เอียงขึ้นขวา','เอียงลงขวา'];
  shell(el,sp,`${calmBtn()}<div class="mgt"></div><div class="bmx"></div><p class="mgmsg" aria-live="polite"></p>`);
  const tb=el.querySelector('.mgt'),bd=el.querySelector('.bmx'),mm=el.querySelector('.mgmsg');
  function tick(){const s=Math.max(0,Math.ceil(left/1000/TS()));tb.innerHTML=timerBar(CALM?MAX-tap:left,CALM?MAX:total,'ช่วงที่ '+Math.min(rd+1,N)+' จาก '+N+(CALM?' · แตะได้อีก '+(MAX-tap):' · '+s+' วินาที'))}
  function ui(){const o=q(),g=beamGo(o,m);tick();mm.textContent=msg||'สว่างแล้ว '+g.hit.length+' จาก '+o.t.length+' มุม';
    bd.innerHTML=`<div class="bmg">${beamSvg(o,m)}${Object.keys(m).map(k=>`<button data-m="i${k}" style="left:${((k%o.w*60+14)/(o.w*60+28)*100).toFixed(2)}%;top:${((k/o.w|0)/o.h*100).toFixed(2)}%;width:${(6000/(o.w*60+28)).toFixed(2)}%;height:${(100/o.h).toFixed(2)}%" aria-label="กระจกแถว ${(k/o.w|0)+1} ช่อง ${k%o.w+1} ${MN[m[k]]}"></button>`).join('')}</div>`}
  const next=()=>{rd++;if(rd>=N){tick();return c.end('win')}m={...Q[rd].m};msg='';ui()};
  c.act=a=>{if(c.over||hold>0)return;if(a==='calm'){calmFlip(el);msg=CALM?'ไม่จับเวลา นับแค่จำนวนครั้งที่แตะ':'';return ui()}
    if(a[0]!=='i')return;const k=a.slice(1);if(m[k]===undefined)return;m[k]=(m[k]+1)%3;tap++;msg='';env.sfx('click');
    if(beamGo(q(),m).ok){msg='ถึงครบทุกมุม';hold=700;env.sfx('clue');return ui()}ui();if(CALM&&tap>=MAX)c.end('fail')};
  let k=0;c.loop(dt=>{if(hold>0){hold-=dt;if(hold<=0){hold=0;next()}return}if(CALM)return;left-=dt;if(left<=0){left=0;tick();return c.end('fail')}if(++k%12===0)tick()});ui();
  c.state=()=>({type:'beam',rd,of:N,tap,hit:beamGo(q(),m).hit.length,need:q().t.length,m:Object.values(m).join(''),hold:hold>0,left:Math.round(left),calm:CALM,over:c.over,key:Q.map(o=>o.y0+JSON.stringify(o.m)+o.t+'/'+o.k).join('|')});
  c.solve=stay=>{let z=0;while(!c.over&&z++<20){const s=q().sol;for(const b in s){let y=0;while(!c.over&&!hold&&m[b]!==s[b]&&y++<3)c.act('i'+b)}if(hold){hold=0;next()}}if(!stay)c.ok()};
  c.fail=stay=>{if(!c.over)c.end('fail');if(!stay)c.ok()};return c}
// ---------- อย่าขยับ: เดินตอนไฟส่องไปทางอื่น หยุดเมื่อมันหันมา ----------
// cfg {time, miss, far ข้อความที่ปลายทาง, who คนถือไฟ} ตารางไฟ hushPlan คืน [[ระยะไฟหันไปทางอื่น, หลอก]] หน่วยมิลลิวินาที · แผ่นพื้นที่ลั่น hushBoards คืนตำแหน่งเริ่มสองหรือสามแผ่น
// วงจรไฟ: a หันไปทางอื่น → t กำลังหันมา → f ส่องทางเดิน → กลับไป a · หลอก = หันมาครึ่งทางแล้วกลับ
const HB=7;
function hushPlan(R,L){return Array.from({length:40},(_,i)=>[Math.round(1700+R()*1700-160*L),i>1&&R()<.16+.08*L?1:0,Math.round(950+R()*850+120*L)])}
function hushBoards(R,L){const n=L>0?3:2,o=[];for(let i=0;i<n;i++)o.push(Math.round((n===2?[24,60]:[18,44,70])[i]+R()*14));return o}
function hush(el,sp,env){const R=rng(sp.seed),L=sp.lvl,cf=sp.cfg||{},total=((cf.time||55)-4*L)*1000,MAX=cf.miss||3,TURN=640-90*L,GRACE=110,SPD=100/9200,W=320,H=196;
  const P=hushPlan(R,L),B=hushBoards(R,L),SAFE=[0,25,50,75];
  let pos=0,left=total,miss=0,on=false,i=0,st='a',tt=P[0][0],full=P[0][0],since=0,msg='',flash=0,ang=1,t=0,bt=0;const c=base(el,sp,env),BEATS=46;
  shell(el,sp,`${calmBtn()}<div class="mgt"></div><canvas class="mgcv" aria-label="ทางเดินมืดกับแสงไฟที่หันไปมา"></canvas><p class="mgmsg" aria-live="polite" style="min-height:2.9em"></p><div class="hsb"></div>`);
  const cv=el.querySelector('.mgcv'),g=hidpi(cv,W,H),tb=el.querySelector('.mgt'),mm=el.querySelector('.mgmsg'),bx=el.querySelector('.hsb');
  const board=()=>B.some(b=>pos>=b&&pos<b+HB),ST={a:'ไฟส่องไปทางอื่น เดินได้',t:'ไฟกำลังหันมา หยุด',f:'ไฟอยู่บนทางเดิน อย่าขยับ'};
  const flip=()=>{if(st==='a'){st='t';tt=full=TURN}else if(st==='t'){if(P[i][1]){st='a';i=(i+1)%P.length;tt=full=P[i][0]}else{st='f';tt=full=P[i][2];since=0}}else{st='a';i=(i+1)%P.length;tt=full=P[i][0]}};
  function caught(){miss++;on=false;const k=SAFE.filter(x=>x<=pos).pop();pos=Math.max(0,k);flash=520;env.sfx('bad');msg='ไฟจับโดนคุณ คุณถอยกลับไปหลังเสา พลาดได้อีก '+Math.max(0,MAX-miss)+' ครั้ง';if(miss>=MAX)c.end('fail')}
  function draw(){const X=30+pos*2.42;g.fillStyle='#0d1318';g.fillRect(0,0,W,H);
    const w=g.createLinearGradient(0,0,0,H);w.addColorStop(0,'#1a242a');w.addColorStop(.72,'#26343a');w.addColorStop(1,'#141c21');g.fillStyle=w;g.fillRect(0,18,W,122);g.fillStyle='#33464a';g.fillRect(0,96,W,3);
    for(let k=0;k<5;k++){const x=12+k*62;g.fillStyle='#0c1216';g.fillRect(x,44,30,96);g.fillStyle='#2b3b40';g.fillRect(x+3,47,24,93);g.fillStyle='#101a1f';g.fillRect(x+7,53,16,20);g.fillStyle='#7d8a72';g.fillRect(x+5,96,3,5)}
    g.fillStyle='#1b140f';g.fillRect(0,140,W,56);for(let k=0;k<=14;k++){const x=30+k*7*2.42;g.fillStyle=B.some(b=>Math.abs(b-k*7)<3.6)?'#00000000':'rgba(255,220,170,.05)';g.fillRect(x,140,1,56)}
    B.forEach(b=>{const x=30+b*2.42;g.fillStyle='#8a6a42';g.fillRect(x,141,HB*2.42,30);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(x+5,149,HB*2.42-9,1.5);g.fillRect(x+3,160,HB*2.42-8,1.5);g.fillStyle='#d8b880';g.fillRect(x,141,HB*2.42,2)});
    SAFE.slice(1).forEach(k=>{const x=30+k*2.42;g.fillStyle='#3a4a4c';g.fillRect(x-9,24,9,118);g.fillStyle='rgba(255,255,255,.07)';g.fillRect(x-9,24,2,118)});
    g.fillStyle='#1f5148';g.fillRect(283,38,30,103);g.fillStyle='#2f7466';g.fillRect(286,42,24,96);g.fillStyle='#f0dca0';g.fillRect(289,96,3,6);g.fillStyle='rgba(255,226,150,'+(.5+.2*Math.sin(t/300))+')';g.fillRect(284,139,28,2);
    // คนถือไฟอยู่หลังกระจกฝ้าเหนือทางเดิน แสงกวาดจากขวามาซ้าย
    const lx=236,ly=26,cov=1-ang,mid=.55+cov*1.55,wd=.30+cov*.62,r=300;g.save();g.globalCompositeOperation='lighter';const gr=g.createRadialGradient(lx,ly,4,lx,ly,r);gr.addColorStop(0,'rgba(255,224,150,.62)');gr.addColorStop(.5,'rgba(255,206,120,.24)');gr.addColorStop(1,'rgba(255,190,90,0)');
    g.fillStyle=gr;g.beginPath();g.moveTo(lx,ly);g.arc(lx,ly,r,mid-wd,mid+wd);g.closePath();g.fill();
    if(cov>.94){g.fillStyle='rgba(255,214,130,.10)';g.fillRect(0,18,W,178)}g.restore();
    g.fillStyle='#ffe9b0';g.beginPath();g.arc(lx,ly,5+cov*3,0,7);g.fill();g.strokeStyle='#0b0f12';g.lineWidth=2;g.stroke();
    // ตัวผู้เล่น: เงาคนกอดสมุด ก้าวสลับขา
    const step=on&&st!=='f'?Math.sin(t/95):0,lit=cov>.94,y=170,bob=Math.abs(step)*2;g.save();g.translate(X,y-bob);if(flash>0)g.translate(Math.sin(t/18)*2,0);const body=flash>0?'#d8604a':lit?'#4c5a66':'#8ea4b4';
    g.fillStyle='rgba(0,0,0,.4)';g.beginPath();g.ellipse(0,bob+1,13,3.4,0,0,7);g.fill();g.strokeStyle=body;g.lineWidth=6;g.lineCap='round';g.beginPath();g.moveTo(-1,-20);g.lineTo(-3+step*8,-1);g.moveTo(1,-20);g.lineTo(3-step*8,-1);g.stroke();
    g.fillStyle=body;g.beginPath();g.moveTo(-8,-44);g.quadraticCurveTo(0,-50,8,-43);g.lineTo(6,-17);g.lineTo(-7,-17);g.closePath();g.fill();g.beginPath();g.arc(3,-54,7.5,0,7);g.fill();g.fillStyle='#e08aa0';g.fillRect(2,-39,11,14);g.fillStyle='#fbeef0';g.fillRect(4,-37,7,1.6);g.fillRect(4,-33,7,1.6);g.strokeStyle=body;g.lineWidth=4;g.beginPath();g.moveTo(-5,-40);g.lineTo(2,-29);g.lineTo(9,-29);g.stroke();g.restore();
    // แถบบอกจังหวะไฟ
    g.fillStyle='rgba(8,12,15,.78)';g.fillRect(0,0,W,17);g.fillStyle=st==='a'?'#8ad8b0':st==='t'?'#ffd36a':'#ff8a70';g.font=font(12,'bold');g.fillText(ST[st],8,12.5);g.fillRect(196,6,116*(st==='a'?1:Math.max(0,tt/full)),5)}
  function ui(){tb.innerHTML=timerBar(CALM?BEATS-bt:left,CALM?BEATS:total,'พลาดได้ '+Math.max(0,MAX-miss)+' ครั้ง'+(CALM?' · เหลือ '+(BEATS-bt)+' จังหวะ':' · '+Math.max(0,Math.ceil(left/1000/TS()))+' วินาที'));mm.textContent=msg||(cf.far||'ประตูปลายทางเดิน')+' อีก '+Math.max(0,Math.ceil((100-pos)/5))+' ก้าว'}
  function btn(){bx.innerHTML=CALM?`<div class="mgrun"><button class="act" data-m="st">นิ่งไว้</button><button class="act primary" data-m="go">ก้าวหนึ่งก้าว</button></div>`:`<button class="act primary mgbig" data-m="w" style="width:100%;touch-action:none;user-select:none;-webkit-user-select:none">กดค้างเพื่อเดิน<small>ปล่อยเพื่อหยุดนิ่ง</small></button>`}
  const done=()=>{if(pos>=100){pos=100;draw();ui();c.end('win');return true}return false};
  // แบบไม่จับเวลา: แต่ละจังหวะบอกว่าไฟอยู่ตรงไหน ก้าวได้ถ้าไฟไม่ได้อยู่บนทางเดิน แผ่นที่ลั่นทำให้ไฟหันมาเร็วขึ้นหนึ่งจังหวะ
  let cq=3;const beat=()=>{bt++;cq--;if(cq<=0){flip();cq=st==='a'?2+(P[i][0]>2500?1:0):1;ang=st==='a'?1:st==='t'?.5:0}if(bt>=BEATS&&!c.over&&pos<100){draw();ui();return c.end('fail')}draw();ui()};
  c.act=m=>{if(c.over)return;if(m==='calm'){on=false;calmFlip(el);msg=CALM?'ไม่จับเวลา ก้าวทีละก้าว ดูไฟก่อนทุกครั้ง':'';cq=2;ang=st==='a'?1:st==='t'?.5:0;btn();draw();return ui()}
    if(!CALM)return;if(m==='go'){msg='';if(st==='f')caught();else{pos=Math.min(100,pos+7);env.sfx('click');if(board()&&st==='a'&&cq>1){cq=1;msg='พื้นลั่น ไฟกำลังจะหันมา'}if(done())return}if(!c.over)beat()}else if(m==='st'){msg='';beat()}};
  const dn=e=>{if(CALM||c.over||!e.target.closest('[data-m=w]'))return;e.preventDefault();on=true;msg=''},up=()=>{on=false};
  bx.addEventListener('pointerdown',dn);['pointerup','pointercancel','pointerleave'].forEach(k=>bx.addEventListener(k,up));bx.addEventListener('contextmenu',e=>e.preventDefault());window.addEventListener('blur',up,{once:true});
  bx.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!CALM&&e.target.closest('[data-m=w]')){e.preventDefault();on=true;msg=''}});bx.addEventListener('keyup',up);
  function step(dt){tt-=dt;const goal=st==='a'?1:st==='t'?(P[i][1]?Math.max(.42,tt/full):Math.max(0,tt/full)):0;ang+=(goal-ang)*Math.min(1,dt/70);if(st==='f')since+=dt;
    if(on&&!c.over){if(st==='f'&&since>GRACE){caught();return}if(st!=='f'){pos+=dt*SPD;if(board()&&st==='a'&&tt>820){tt=820;msg='พื้นลั่น ไฟกำลังจะหันมา';env.sfx('creak')}if(done())return}}if(tt<=0)flip()}
  let k=0;c.loop(dt=>{t+=dt;if(flash>0)flash-=dt;if(!CALM){left-=dt;step(dt);if(c.over)return;if(left<=0){left=0;draw();ui();return c.end('fail')}}draw();if(++k%10===0)ui()});btn();draw();ui();
  c.state=()=>({type:'hush',pos:Math.round(pos),miss,tick:st,left:Math.round(left),calm:CALM,over:c.over,got:on,i,key:P.slice(0,12).join('|')+'/'+B});c._step=step;c._on=v=>{on=v};c._st=()=>({st,tt,pos,miss,i,trick:P[i][1]});
  c.solve=stay=>{let z=0;while(!c.over&&z++<9000){on=st==='a'&&tt>140&&pos<100;step(20)}if(!c.over){pos=100;done()}if(!stay)c.ok()};c.fail=stay=>{if(!c.over)c.end('fail');if(!stay)c.ok()};return c}
// ---------- ไร่อ้อยตอนกลางคืน: เดินทะลุไร่ในวงโคมเล็ก ๆ ตามใบอ้อยหัก หลบคนเฝ้าไร่ ----------
// cfg {time, miss, goal ชื่อปลายทาง, who คนที่เดินเฝ้า} · mazeMake คืนไร่ 8x7 ช่อง {o ทางเปิดของแต่ละช่อง (บิต 1 บน 2 ขวา 4 ล่าง 8 ซ้าย), path เส้นที่ถูก, mark ช่องที่มีใบหักบอกทาง, g เส้นเดินของคนเฝ้า}
// คนเฝ้าเดินจากในซอยข้างออกมาถึงเส้นทางแล้วกลับ ไม่เดินทับเส้นทางเกินหนึ่งช่อง จึงรอจังหวะผ่านได้เสมอ
const MZW=8,MZH=7,MZD=[[0,-1,1,4],[1,0,2,8],[0,1,4,1],[-1,0,8,2]];
function mazeMake(R,L){for(let tr=0;tr<60;tr++){const N=MZW*MZH,o=Array(N).fill(0),s=(MZH-1)*MZW,seen=new Set([s]),st=[s];
  while(st.length){const c=st[st.length-1],x=c%MZW,y=(c/MZW)|0,f=MZD.map((d,i)=>[x+d[0],y+d[1],i]).filter(([a,b])=>a>=0&&b>=0&&a<MZW&&b<MZH&&!seen.has(b*MZW+a));if(!f.length){st.pop();continue}const [a,b,i]=f[Math.floor(R()*f.length)],n=b*MZW+a;o[c]|=MZD[i][2];o[n]|=MZD[i][3];seen.add(n);st.push(n)}
  const from=(a,ban)=>{const p={[a]:-1},q=[a];while(q.length){const c=q.shift();MZD.forEach((d,i)=>{if(o[c]&d[2]){const n=c+d[0]+d[1]*MZW;if(!(n in p)&&!(ban||[]).includes(n)){p[n]=c;q.push(n)}}})}return p};
  const p=from(s),back=(p,e)=>{const r=[];for(let c=e;c!==-1;c=p[c])r.unshift(c);return r};let path=[];for(let y=0;y<2;y++)for(let x=MZW-3;x<MZW;x++){const r=back(p,y*MZW+x);if(r.length>path.length)path=r}
  if(path.length<17||path.length>27)continue;
  const g=[];for(let k=5;k<path.length-2&&g.length<1+(L>1?1:0);k++){const a=path[k],q=from(a,path.filter(c=>c!==a)),e=Object.keys(q).map(c=>back(q,+c)).filter(r=>r.length>=4).sort((a,b)=>a.length-b.length||a[a.length-1]-b[b.length-1])[0];if(e){g.push(e.slice(0,5));k+=6}}
  if(!g.length)continue;
  const mark=path.slice(0,-1).map((c,i)=>i).filter(i=>i<1||R()<.62-.1*L);return{o,s,e:path[path.length-1],path,mark,g}}return mazeMake(rng(Math.floor(R()*1e9)),0)}
function maze(el,sp,env){const R=rng(sp.seed),L=sp.lvl,cf=sp.cfg||{},total=((cf.time||80)-5*L)*1000,MAX=cf.miss||3,W=320,H=280,Z=40,M=mazeMake(R,L),STEP=132,GS=720-60*L,WHO=cf.who||'คนเฝ้าไร่',BEATS=M.path.length*2+26;
  let at=M.s,px=0,py=0,left=total,miss=0,msg='',t=0,flash=0,mv=0,dir=0,bt=0,hold=-1,look=1;const trail=[M.s],GD=M.g.map((r,i)=>({r,i:r.length-1-i%2,d:-1,tt:GS,x:0,y:0}));const cx=c=>(c%MZW)*Z+Z/2,cy=c=>((c/MZW)|0)*Z+Z/2;px=cx(at);py=cy(at);GD.forEach(q=>{q.x=cx(q.r[q.i]);q.y=cy(q.r[q.i])});
  const c=base(el,sp,env);shell(el,sp,`${calmBtn()}<div class="mgt"></div><canvas class="mgcv" style="touch-action:none" aria-label="ไร่อ้อยตอนกลางคืนมองจากข้างบน"></canvas><p class="mgmsg" aria-live="polite" style="min-height:2.9em"></p><div class="mzp" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;width:100%;max-width:300px;margin:0 auto">${[['',-1],['ขึ้น',0],['',-1],['ซ้าย',3],['ลง',2],['ขวา',1]].map(([l,i])=>i<0?'<span></span>':`<button class="act" style="width:100%;margin:0;text-align:center;justify-content:center;padding:12px 4px;touch-action:none;user-select:none;-webkit-user-select:none" data-m="d${i}">${l}</button>`).join('')}</div>`);
  const cv=el.querySelector('.mgcv'),g=hidpi(cv,W,H),tb=el.querySelector('.mgt'),mm=el.querySelector('.mgmsg'),pad=el.querySelector('.mzp');
  // ชั้นไร่วาดครั้งเดียว
  const off=()=>{const k=document.createElement('canvas');k.width=W*2;k.height=H*2;const q=k.getContext('2d');q.scale(2,2);return[k,q]},[bg,b]=off(),[dk,d]=off(),V=rng(sp.seed^77);
  b.fillStyle='#16240f';b.fillRect(0,0,W,H);for(let i=0;i<1500;i++){const x=V()*W,y=V()*H,h=8+V()*13;b.strokeStyle=['#2e4a1c','#3d5f24','#4f7630','#25401a'][Math.floor(V()*4)];b.lineWidth=1+V()*1.4;b.beginPath();b.moveTo(x,y);b.quadraticCurveTo(x+(V()-.5)*8,y-h*.6,x+(V()-.5)*15,y-h);b.stroke()}
  const road=(w,col)=>{b.strokeStyle=col;b.lineWidth=w;b.lineCap='round';M.o.forEach((v,i)=>{[1,2].forEach(k=>{if(v&MZD[k][2]){b.beginPath();b.moveTo(cx(i),cy(i));b.lineTo(cx(i)+MZD[k][0]*Z,cy(i)+MZD[k][1]*Z);b.stroke()}})})};road(26,'#0f190b');road(22,'#5a4328');road(15,'#6e5434');
  for(let i=0;i<420;i++){const x=V()*W,y=V()*H,q=b.getImageData(x*2|0,y*2|0,1,1).data;if(q[0]>80){b.fillStyle=V()<.5?'rgba(40,28,14,.5)':'rgba(170,140,90,.35)';b.fillRect(x,y,1+V()*3,1)}}
  M.mark.forEach(i=>{const a=M.path[i],n=M.path[i+1],x=cx(a),y=cy(a),an=Math.atan2(cy(n)-y,cx(n)-x);b.save();b.translate(x,y);b.rotate(an);b.strokeStyle='#f0e2a0';b.lineWidth=2.4;b.lineCap='round';b.beginPath();b.moveTo(-9,5);b.lineTo(8,0);b.moveTo(2,-5);b.lineTo(8,0);b.lineTo(2,6);b.stroke();b.restore()});
  const glow=(x,y,r,a)=>{const q=d.createRadialGradient(x,y,r*.35,x,y,r);q.addColorStop(0,'rgba(0,0,0,'+a+')');q.addColorStop(1,'rgba(0,0,0,0)');d.fillStyle=q;d.beginPath();d.arc(x,y,r,0,7);d.fill()};
  const gf=q=>{const n=q.r[q.i+q.d];return n==null?null:n};
  function draw(){const gust=!CALM&&Math.sin(t/2300)>.86,r=(gust?50:72)+Math.sin(t/170)*1.6;g.drawImage(bg,0,0,W,H);
    const ex=cx(M.e),ey=cy(M.e);g.fillStyle='#e8e4d8';g.fillRect(ex-10,ey-6,20,12);g.fillStyle='#b9583a';g.fillRect(ex-13,ey+8,26,2);
    GD.forEach(q=>{g.fillStyle='rgba(0,0,0,.4)';g.beginPath();g.ellipse(q.x,q.y+7,8,3,0,0,7);g.fill();g.fillStyle='#8a6a48';g.beginPath();g.arc(q.x,q.y,7,0,7);g.fill();g.fillStyle='#d8b06a';g.beginPath();g.arc(q.x,q.y-2,9,Math.PI,0);g.fill()});
    const bob=mv>0?Math.sin(t/60)*1.5:0;g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.ellipse(px,py+8,8,3,0,0,7);g.fill();g.fillStyle=flash>0?'#e0705a':'#9fc0d8';g.beginPath();g.ellipse(px,py+1+bob,6.5,8,0,0,7);g.fill();g.fillStyle=flash>0?'#f0a080':'#e8d0b0';g.beginPath();g.arc(px,py-7+bob,4.6,0,7);g.fill();g.fillStyle='#ffd878';g.beginPath();g.arc(px+look*8,py+bob,3,0,7);g.fill();
    d.globalCompositeOperation='source-over';d.clearRect(0,0,W,H);d.fillStyle='rgba(5,9,12,.965)';d.fillRect(0,0,W,H);d.globalCompositeOperation='destination-out';glow(px,py,r,1);glow(ex,ey,26+Math.sin(t/420)*3,.62);
    GD.forEach(q=>{glow(q.x,q.y,24,.85);const n=gf(q);if(n!=null){const a=Math.atan2(cy(n)-q.y,cx(n)-q.x);d.fillStyle='rgba(0,0,0,.6)';d.beginPath();d.moveTo(q.x,q.y);d.arc(q.x,q.y,46,a-.32,a+.32);d.closePath();d.fill()}});
    g.drawImage(dk,0,0,W,H);g.save();g.globalCompositeOperation='lighter';const w=g.createRadialGradient(px,py,2,px,py,r);w.addColorStop(0,'rgba(255,190,90,.20)');w.addColorStop(1,'rgba(255,160,60,0)');g.fillStyle=w;g.fillRect(0,0,W,H);
    GD.forEach(q=>{const n=gf(q);if(n!=null){const a=Math.atan2(cy(n)-q.y,cx(n)-q.x);g.fillStyle='rgba(190,220,255,.20)';g.beginPath();g.moveTo(q.x,q.y);g.arc(q.x,q.y,46,a-.32,a+.32);g.closePath();g.fill()}});g.restore();
    if(gust){g.strokeStyle='rgba(200,220,210,.16)';g.lineWidth=1;for(let i=0;i<7;i++){const y=20+i*40,x=(t/3+i*70)%420-60;g.beginPath();g.moveTo(x,y);g.lineTo(x+46,y-5);g.stroke()}}}
  function ui(){tb.innerHTML=timerBar(CALM?BEATS-bt:left,CALM?BEATS:total,'โดนทักได้ '+Math.max(0,MAX-miss)+' ครั้ง'+(CALM?' · เหลือ '+(BEATS-bt)+' ก้าว':' · '+Math.max(0,Math.ceil(left/1000/TS()))+' วินาที'));mm.textContent=msg||'ใบอ้อยหักสีซีดชี้ทาง ไปให้ถึงแสงจางของ'+(cf.goal||'ที่หมาย')}
  function seen(){const q=GD.find(q=>q.r[q.i]===at||gf(q)===at);if(!q)return false;miss++;flash=500;env.sfx('bad');for(let i=0;i<4&&trail.length>1;i++)trail.pop();at=trail[trail.length-1];mv=0;px=cx(at);py=cy(at);q.i=q.r.length-1;q.d=-1;q.tt=GS;q.x=cx(q.r[q.i]);q.y=cy(q.r[q.i]);if(!CALM)left=Math.max(1,left-3000);msg=WHO+'ชวนคุยเรื่องฝน กว่าจะปลีกตัวได้ต้องถอยมาไกล โดนทักได้อีก '+Math.max(0,MAX-miss)+' ครั้ง';if(miss>=MAX)c.end('fail');return true}
  const win=()=>{if(at!==M.e)return false;px=cx(at);py=cy(at);draw();ui();c.end('win');return true};
  const walk=q=>{if(q.i+q.d<0||q.i+q.d>=q.r.length)q.d=-q.d;q.i+=q.d;if(q.i===0||q.i===q.r.length-1)q.d=-q.d};
  function go(i){if(c.over||mv>0)return false;if(!(M.o[at]&MZD[i][2])){env.sfx('click');msg='ตรงนี้อ้อยแน่น เดินไม่ได้';ui();return false}msg='';at+=MZD[i][0]+MZD[i][1]*MZW;if(i&1)look=i===1?1:-1;if(trail[trail.length-2]===at)trail.pop();else trail.push(at);mv=STEP;
    if(CALM){mv=0;px=cx(at);py=cy(at);bt++;if(win())return true;if(!seen()&&bt%2===0){GD.forEach(q=>{walk(q);q.x=cx(q.r[q.i]);q.y=cy(q.r[q.i])});seen()}if(!c.over&&bt>=BEATS){ui();c.end('fail');return true}draw();ui()}return true}
  c.act=m=>{if(c.over)return;if(m==='calm'){calmFlip(el);hold=-1;msg=CALM?'ไม่จับเวลา คนเฝ้าขยับทุกสองก้าวของคุณ':'';draw();return ui()}if(/^d[0-3]$/.test(m)){if(CALM||hold<0)go(+m[1])}};
  pad.addEventListener('pointerdown',e=>{const x=e.target.closest('[data-m]');if(!x||CALM||c.over)return;e.preventDefault();hold=+x.dataset.m[1];go(hold)});const up=()=>{setTimeout(()=>{hold=-1},0)};['pointerup','pointercancel','pointerleave'].forEach(k=>pad.addEventListener(k,up));pad.addEventListener('contextmenu',e=>e.preventDefault());
  cv.addEventListener('pointerdown',e=>{if(c.over)return;e.preventDefault();const r=cv.getBoundingClientRect(),dx=(e.clientX-r.left)*W/r.width-px,dy=(e.clientY-r.top)*H/r.height-py;if(Math.abs(dx)+Math.abs(dy)>8)go(Math.abs(dx)>Math.abs(dy)?dx>0?1:3:dy>0?2:0)});
  function step(dt){if(mv>0){mv-=dt;const k=Math.min(1,dt/Math.max(dt,mv+dt));px+=(cx(at)-px)*k;py+=(cy(at)-py)*k;if(mv<=0){px=cx(at);py=cy(at);if(win())return;if(seen())return;if(hold>=0&&M.o[at]&MZD[hold][2])go(hold)}}
    GD.forEach(q=>{q.tt-=dt;const n=q.r[q.i];q.x+=(cx(n)-q.x)*Math.min(1,dt/150);q.y+=(cy(n)-q.y)*Math.min(1,dt/150);if(q.tt<=0){q.tt=GS;walk(q)}});if(mv<=0)seen()}
  let k=0;c.loop(dt=>{t+=dt;if(flash>0)flash-=dt;if(!CALM){left-=dt;step(dt);if(c.over)return;if(left<=0){left=0;draw();ui();return c.end('fail')}}draw();if(++k%10===0)ui()});draw();ui();
  c.state=()=>({type:'maze',at,end:M.e,miss,left:Math.round(left),calm:CALM,over:c.over,bt,need:M.path.length,key:M.o.join('')+'/'+M.g.join('|')});c._m=M;c._go=go;
  c.solve=stay=>{if(!c.over){at=M.e;win()}if(!stay)c.ok()};c.fail=stay=>{if(!c.over)c.end('fail');if(!stay)c.ok()};return c}

// ---------- กลองวัด: โคมลอยตามเชือกมาถึงห่วงเหนือหน้ากลอง แล้วตีด้วยมือที่โคมบอก ----------
// cfg {time ไม่ใช้, miss, ghost:1 รอบท้ายลูกสุดท้ายไม่มีโคมนำ, who คนโบกโคม} · drumMake คืนรอบละ {t เวลาถึงห่วง(ms), h มือ 0 ซ้าย 1 ขวา, g ลูกที่ไม่มีโคมนำ}
function drumMake(R,L){return[0,1,2].map(n=>{const len=[5,6,7][n],st=[620,540,500][n]-26*L,a=[];let t=1900,h=R()<.5?0:1;for(let i=0;i<len;i++){a.push({t:Math.round(t),h,g:0});const last=i===len-2&&n===2;t+=last?1240:(i%3===2&&R()<.6?st*1.6:st);h=R()<.62?1-h:h}a[len-1].g=n===2?1:0;return a})}
function drum(el,sp,env){const R=rng(sp.seed),L=sp.lvl,cf=sp.cfg||{},MAX=cf.miss||5,W=320,H=214,B=drumMake(R,L),TV=1650,WIN0=190-18*L,HX=92,HY=66,WHO=cf.who||'เด็กวัด';
  let n=0,i=0,t=0,miss=0,msg='',hit=[0,0],good=0,glow=0,bad=0,rest=0;const c=base(el,sp,env),Q=()=>B[Math.min(n,2)],TOT=B.reduce((a,b)=>a+b.length,0);
  shell(el,sp,`${calmBtn()}<div class="mgt"></div><canvas class="mgcv" style="touch-action:none" aria-label="กลองวัดกับโคมบอกจังหวะ"></canvas><p class="mgmsg" aria-live="polite" style="min-height:2.9em"></p><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%"><button class="act primary" style="width:100%;margin:0;min-height:74px;text-align:center;touch-action:none;user-select:none;-webkit-user-select:none;display:block" data-m="h0">มือซ้าย<small style="display:block;margin:2px 0 0">โคมส้ม</small></button><button class="act primary" style="width:100%;margin:0;min-height:74px;text-align:center;touch-action:none;user-select:none;-webkit-user-select:none;display:block" data-m="h1">มือขวา<small style="display:block;margin:2px 0 0">โคมขาว</small></button></div>`);
  const cv=el.querySelector('.mgcv'),g=hidpi(cv,W,H),tb=el.querySelector('.mgt'),mm=el.querySelector('.mgmsg');
  // ฉากหลังวาดครั้งเดียว: ในหอกลองตอนค่ำ เสาไม้ ช่องลม ฟ้ากลางคืน
  const bg=document.createElement('canvas');bg.width=W*2;bg.height=H*2;const b=bg.getContext('2d'),V=rng(sp.seed^91);b.scale(2,2);
  {const s=b.createLinearGradient(0,0,0,H);s.addColorStop(0,'#101a30');s.addColorStop(.6,'#2a3350');s.addColorStop(1,'#3a3040');b.fillStyle=s;b.fillRect(0,0,W,H);for(let k=0;k<46;k++){b.fillStyle=`rgba(240,236,210,${.25+V()*.5})`;b.fillRect(V()*W,V()*110,1.2,1.2)}
   b.fillStyle='#18203a';b.beginPath();b.moveTo(0,150);for(let x=0;x<=W;x+=16)b.lineTo(x,128+Math.sin(x/37)*11+Math.sin(x/17)*4);b.lineTo(W,H);b.lineTo(0,H);b.fill();
   const wood=(x,y,w,h,v)=>{const q=v?b.createLinearGradient(x,0,x+w,0):b.createLinearGradient(0,y,0,y+h);q.addColorStop(0,'#3a2212');q.addColorStop(.35,'#84532a');q.addColorStop(1,'#241409');b.fillStyle=q;b.fillRect(x,y,w,h);for(let k=0;k<(v?h:w)/7;k++){b.fillStyle=`rgba(20,10,4,${.1+V()*.18})`;v?b.fillRect(x+V()*w,y+V()*h,1,10+V()*18):b.fillRect(x+V()*w,y+V()*h,10+V()*18,1)}};
   wood(0,0,W,16);wood(0,186,W,28);wood(4,10,16,180,1);wood(300,10,16,180,1);wood(196,10,8,180,1);for(let k=0;k<6;k++)wood(206,150+k*0,94,6)}
  const xy=(q,tt)=>{const u=(q.t-tt)/TV,x=HX+u*250;return[x,HY-Math.sin(Math.min(1,Math.max(0,u))*Math.PI)*22]};
  function lamp(x,y,h,a){g.globalAlpha=a;const q=g.createRadialGradient(x,y,1,x,y,26);q.addColorStop(0,h?'rgba(225,238,255,.75)':'rgba(255,170,70,.8)');q.addColorStop(1,'rgba(255,160,60,0)');g.fillStyle=q;g.fillRect(x-26,y-26,52,52);g.fillStyle=h?'#eef4ff':'#ffa53e';g.beginPath();g.ellipse(x,y,9,11,0,0,7);g.fill();g.strokeStyle=h?'#8fa8c8':'#a85a18';g.lineWidth=1.3;for(const k of[-4,0,4]){g.beginPath();g.ellipse(x,y,Math.abs(k)||.5,11,0,0,7);g.stroke()}g.fillStyle='#3a2212';g.fillRect(x-4,y-13,8,3);g.fillRect(x-4,y+10,8,3);g.fillStyle=h?'#20304a':'#4a2208';g.font=font(11,'bold');g.textAlign='center';g.fillText(h?'ข':'ซ',x,y+4);g.textAlign='left';g.globalAlpha=1}
  function draw(){g.drawImage(bg,0,0,W,H);const sh=(hit[0]+hit[1])>0?Math.sin(t/11)*2*Math.max(hit[0],hit[1])/160:0;
    g.strokeStyle='#b8986a';g.lineWidth=1.5;g.beginPath();for(let k=0;k<=20;k++){const u=k/20,x=HX+u*250,y=HY-14-Math.sin(u*Math.PI)*22;k?g.lineTo(x,y):g.moveTo(x,y)}g.stroke();
    // กลอง
    const cx=HX,cy=146+sh;g.fillStyle='rgba(0,0,0,.4)';g.beginPath();g.ellipse(cx,196,66,8,0,0,7);g.fill();g.fillStyle='#3a2010';g.fillRect(cx-54,176,8,22);g.fillRect(cx+46,176,8,22);
    let q=g.createRadialGradient(cx-14,cy-14,6,cx,cy,58);q.addColorStop(0,'#c8482e');q.addColorStop(1,'#5a1810');g.fillStyle=q;g.beginPath();g.arc(cx,cy,58,0,7);g.fill();for(let k=0;k<28;k++){const a=k/28*Math.PI*2;g.fillStyle='#e8b850';g.beginPath();g.arc(cx+Math.cos(a)*53,cy+Math.sin(a)*53,2.4,0,7);g.fill()}
    q=g.createRadialGradient(cx-10,cy-12,4,cx,cy,47);q.addColorStop(0,'#f4e2ba');q.addColorStop(.7,'#dcc08a');q.addColorStop(1,'#a88450');g.fillStyle=q;g.beginPath();g.arc(cx,cy,47,0,7);g.fill();g.fillStyle='rgba(70,40,16,.5)';g.beginPath();g.arc(cx,cy,15,0,7);g.fill();
    [0,1].forEach(h=>{if(hit[h]>0){const a=hit[h]/200,x=cx+(h?17:-17);g.strokeStyle=h?`rgba(220,236,255,${a})`:`rgba(255,180,90,${a})`;g.lineWidth=3;g.beginPath();g.arc(x,cy,12+(1-a)*44,0,7);g.stroke()}
      const x=cx+(h?17:-17),k=hit[h]>0?hit[h]/200:0;g.save();g.translate(x+(h?46:-46)*(1-k*.55),cy-26+k*22);g.rotate((h?-1:1)*(.9-k*.5));g.fillStyle='#8a5a2c';g.fillRect(-2.5,-34,5,40);g.fillStyle='#e8dcc0';g.beginPath();g.ellipse(0,8,8,9,0,0,7);g.fill();g.restore()});
    // ห่วงที่โคมต้องมาถึง
    const nx=Q()[i],near=nx&&!rest&&Math.abs((CALM?nx.t:t)-nx.t)<WIN0;g.strokeStyle=bad>0?'#ff7a60':glow>0?'#9af0c0':near?'#ffe9a0':'rgba(255,240,200,.65)';g.lineWidth=near||glow>0?4:2.5;g.beginPath();g.arc(HX,HY,17,0,7);g.stroke();
    if(!rest)for(let k=i;k<Q().length;k++){const q=Q()[k],tt=CALM?Q()[i].t:t,[x,y]=xy(q,tt);if(x>W+14||x<20)continue;if(q.g&&!CALM){g.setLineDash([3,3]);g.strokeStyle='rgba(255,240,200,.28)';g.lineWidth=1.5;g.beginPath();g.ellipse(x,y,8,10,0,0,7);g.stroke();g.setLineDash([])}else lamp(x,y,q.h,k===i?1:.86)}
    if(rest>0){g.fillStyle='rgba(8,10,18,.55)';g.fillRect(112,84,178,34);g.fillStyle='#ffe9b8';g.font=font(15,'bold');g.textAlign='center';g.fillText(n>=2?'รอบสุดท้าย เจ็ดลูก':'รอบที่ '+(n+1)+' · '+Q().length+' ลูก',201,106);g.textAlign='left'}}
  function ui(){tb.innerHTML=timerBar(MAX-miss,MAX,'รอบ '+Math.min(3,n+1)+'/3 · ลูกที่ '+Math.min(i+1,Q().length)+'/'+Q().length+' · เพี้ยนได้อีก '+Math.max(0,MAX-miss)+' ลูก');const q=Q()[i];mm.textContent=msg||(q&&q.g?'ลูกท้ายไม่มีโคมนำ เว้นให้นานกว่าลูกอื่น แล้วตีเอง มือไหนก็ได้':'โคมถึงห่วงเมื่อไร ตีด้วยมือที่โคมบอก')}
  function slip(w){miss++;bad=260;msg=w;env.sfx('bad');if(miss>=MAX){ui();draw();c.end('fail');return true}return false}
  function next(){i++;if(i>=Q().length){n++;i=0;t=0;if(n>=3){n=2;i=Q().length-1;draw();c.end('win');return}rest=900;msg=n===2?WHO+'ชูเจ็ดนิ้ว แล้วเอาโคมลงก่อนลูกสุดท้าย':WHO+'โบกโคมเร็วขึ้นอีกนิด'}ui()}
  function beat(h){if(c.over||rest>0)return;const q=Q()[i];if(!q)return;hit[h]=200;env.sfx(h?'drumR':'drumL');const d=CALM?0:t-q.t;
    if(!CALM&&d<-WIN0*2.1){return ui()}// ตีเล่นก่อนโคมมาถึงไม่นับ
    if(Math.abs(d)>WIN0){if(slip(d<0?'เร็วไปนิด รอโคมเข้าห่วงก่อน':'ช้าไปนิด'))return;return next()}
    if(!q.g&&h!==q.h){if(slip('มือสลับกัน โคมลูกนี้เป็นมือ'+(q.h?'ขวา':'ซ้าย')))return;return next()}
    good++;glow=240;msg=Math.abs(d)<WIN0*.45?'ตรงพอดี':'ได้แล้ว';next()}
  c.act=m=>{if(c.over)return;if(m==='calm'){calmFlip(el);rest=0;t=CALM?0:Math.max(0,Q()[i].t-TV);msg=CALM?'ไม่จับจังหวะ โคมรออยู่ที่ห่วง แค่ตีให้ถูกมือ':'';draw();return ui()}if((m==='h0'||m==='h1')&&!pd)beat(+m[1])};
  let pd=0;el.querySelectorAll('[data-m=h0],[data-m=h1]').forEach(x=>x.addEventListener('pointerdown',e=>{e.preventDefault();pd=1;setTimeout(()=>{pd=0},350);beat(+x.dataset.m[1])}));
  const key=e=>{if(!el.isConnected||c.over)return document.removeEventListener('keydown',key);if(e.repeat)return;if(e.key==='ArrowLeft'){e.preventDefault();beat(0)}else if(e.key==='ArrowRight'){e.preventDefault();beat(1)}};document.addEventListener('keydown',key);
  let k=0;c.loop(dt=>{hit[0]=Math.max(0,hit[0]-dt);hit[1]=Math.max(0,hit[1]-dt);glow=Math.max(0,glow-dt);bad=Math.max(0,bad-dt);if(!CALM){if(rest>0)rest=Math.max(0,rest-dt);else{t+=dt;const q=Q()[i];if(q&&t-q.t>WIN0){if(slip(q.g?'ลูกท้ายเงียบไป ทุกคนรออยู่':'โคมผ่านห่วงไปแล้ว'))return;next();if(c.over)return}}}else rest=0;draw();if(++k%6===0)ui()});draw();ui();
  c.state=()=>({type:'drum',n,i,miss,good,at:Math.round(t),calm:CALM,over:c.over,key:JSON.stringify(B)});c._b=beat;c._B=B;c._t=v=>{t=v;rest=0};
  c.solve=stay=>{let z=0;while(!c.over&&z++<60){rest=0;t=Q()[i].t;beat(Q()[i].h)}if(!stay)c.ok()};c.fail=stay=>{if(!c.over)c.end('fail');if(!stay)c.ok()};return c}

// ---------- ผังญาติ: วางชื่อลงผังบ้านให้ตรงกับคำบอกเล่า รอบสองมีคำบอกเล่าผิดหนึ่งข้อ ----------
// ที่ในผัง 0 ยาย 1 ป้า 2 แม่ 3 พ่อ 4 ลูกโต 5 ลูกเล็ก (รอบแรกไม่มีป้า) · อายุเขียนไว้ในผัง คำว่าแก่กว่าจึงตอบได้เสมอ
// treeMake คืนรอบละ {sl:[ที่ที่ใช้], nm:[ชื่อ], at:[ที่ของชื่อแต่ละคน], st:[{k,a,b,t}], lie:ข้อที่ผิดหรือ -1} พิสูจน์ด้วยการลองครบทุกแบบว่ามีคำตอบเดียว
const TRS=['ยาย','ป้า','แม่','พ่อ','ลูกคนโต','ลูกคนเล็ก'],TRA=[78,51,44,47,15,7],TRX=[[114,4],[4,82],[114,82],[224,82],[68,160],[172,160]],TRN=['หมอก','ดิน','แก้ว','ฝน','ใบ','ทราย','มุก','เมฆ','ขิง','ส้ม','อ้น','ตุ้ม','จุก','แต้ม'];
const TRF={old:(x,y)=>TRA[x]>TRA[y],kid:(x,y)=>(x>3&&(y===2||y===3))||((x===1||x===2)&&y===0),sib:(x,y)=>(x>3&&y>3)||(x+y===3&&x>0&&y>0),wed:(x,y)=>x+y===5&&x>1&&y>1&&x<4&&y<4,gran:(x,y)=>x>3&&y===0,aunt:(x,y)=>x>3&&y===1,blood:(x,y)=>(x===3&&y<3)||(y===3&&x<3),root:x=>x===0||x===3,young:x=>x>3,grown:x=>x<4};
const TRT={old:(a,b)=>`${a}แก่กว่า${b}`,kid:(a,b)=>`${a}เป็นลูกของ${b}`,sib:(a,b)=>`${a}กับ${b}เป็นพี่น้องกัน`,wed:(a,b)=>`${a}แต่งงานกับ${b}`,gran:(a,b)=>`${a}เรียก${b}ว่ายาย`,aunt:(a,b)=>`${a}เรียก${b}ว่าป้า`,blood:(a,b)=>`${a}กับ${b}ไม่ใช่ญาติทางสายเลือด`,root:a=>`พ่อแม่ของ${a}ไม่ได้อยู่ในผังนี้`,young:a=>`${a}ยังไม่โต`,grown:a=>`${a}โตแล้ว`};
const trOk=(q,at)=>TRF[q.k](at[q.a],q.b==null?0:at[q.b]),trBad=(o,at)=>o.st.filter(q=>!trOk(q,at)).length;
function trPerm(a){if(a.length<2)return [a];const out=[];a.forEach((x,i)=>trPerm(a.filter((_,j)=>j!==i)).forEach(p=>out.push([x,...p])));return out}
function treeRound(R,n,liar,names,min){const sl=n===5?[0,2,3,4,5]:[0,1,2,3,4,5],all=trPerm(sl);let best=null;
  for(let z=0;z<60&&!best;z++){const at=shuffle(sl.slice(),R),T=[],F=[];for(const k in TRF){const one=k==='root'||k==='young'||k==='grown';for(let a=0;a<n;a++)for(let b=0;b<(one?1:n);b++){if(!one&&(a===b||(b<a&&(k==='sib'||k==='wed'||k==='blood'))))continue;if(k==='aunt'&&n===5)continue;(trOk({k,a,b:one?null:b},at)?T:F).push({k,a,b:one?null:b})}}
    // ไม่ให้คำบอกเล่าแบบเดียวกันเกินสองข้อ
    const pick=(L,S)=>{for(const q of shuffle(L.slice(),R))if(S.filter(s=>s.k===q.k).length<2&&!S.some(s=>s.k===q.k&&s.a===q.a&&s.b===q.b))return q;return null};
    const S=[];if(liar){const q=shuffle(F.filter(q=>q.k!=='old'&&q.k!=='blood'),R)[0];q.lie=1;S.push(q)}
    const uniq=S=>{let c=0;for(const p of all){let w=0;for(const q of S)if(!trOk(q,p)&&++w>(liar?1:0))break;if(w<=(liar?1:0)&&++c>1)return false}return c===1};
    let g=0;while(!uniq(S)&&g++<22){const q=pick(T,S);if(!q)break;S.push(q)}if(!uniq(S))continue;
    for(let i=S.length-1;i>=0;i--){if(S[i].lie)continue;const W=S.filter((_,j)=>j!==i);if(uniq(W))S.splice(i,1)}
    // เติมข้อที่จริงให้คิดต่อได้หลายทาง ไม่ต้องไล่จากข้อเดียว
    while(S.length<min){const q=pick(T,S);if(!q)break;S.push(q)}
    best={at,S};break}
  const st=shuffle(best.S,R).map(q=>({k:q.k,a:q.a,b:q.b,lie:q.lie||0,t:TRT[q.k](names[q.a],q.b==null?'':names[q.b])}));return {sl,nm:names,at:best.at,st,lie:st.findIndex(q=>q.lie)}}
function treeMake(R,L){const N=shuffle(TRN.slice(),R);return [treeRound(R,5,0,N.slice(0,5),6-(L>=2?1:0)),treeRound(R,6,1,N.slice(5,11),8-(L>=2?1:0))]}
function tree(el,sp,env){const R=rng(sp.seed),L=sp.lvl,cf=sp.cfg||{},Q=treeMake(R,L),MAX=Math.max(2,(cf.miss||3)-(L>=2?1:0)),WHO=cf.who||'คนเล่า';let rd=0,put={},sel=null,cut=[],miss=0,msg='';const c=base(el,sp,env),q=()=>Q[Math.min(rd,1)];
  shell(el,sp,`<div class="mgt"></div><div class="trx"></div><p class="mgmsg" aria-live="polite" style="min-height:2.6em"></p>`);
  const tb=el.querySelector('.mgt'),bx=el.querySelector('.trx'),mm=el.querySelector('.mgmsg'),V=rng(sp.seed^57);
  // พื้นดินใต้ต้นไม้ กับใบไม้ร่วง วาดครั้งเดียว
  let soil='';for(let i=0;i<70;i++){const x=V()*320,y=V()*214;soil+=`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(1+V()*3).toFixed(1)}" ry="${(.6+V()*1.4).toFixed(1)}" fill="${V()<.5?'#5c4029':'#9a7650'}" opacity=".5"/>`}for(let i=0;i<9;i++){const x=V()*320,y=V()*214,a=V()*360|0;soil+=`<path d="M0 0q7-6 14 0q-7 6-14 0Z" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a})" fill="${V()<.5?'#6f7a38':'#b08a3a'}" opacity=".75"/>`}
  const line=(d)=>`<path d="${d}" fill="none" stroke="#3a2412" stroke-width="5" stroke-linecap="round" opacity=".55"/><path d="${d}" fill="none" stroke="#e2c69a" stroke-width="1.6" stroke-linecap="round" opacity=".75"/>`;
  function svg(o){const six=o.sl.length===6;return `<svg viewBox="0 0 320 214" width="100%" style="display:block" aria-hidden="true"><defs><radialGradient id="trg" cx=".5" cy=".4" r=".8"><stop offset="0" stop-color="#a27c52"/><stop offset="1" stop-color="#60432a"/></radialGradient></defs><rect width="320" height="214" rx="10" fill="url(#trg)"/>${soil}${line('M160 52V84')}${six?line('M160 68H50V84'):''}${line('M204 107H226')}${line('M215 107V146H114V162M215 146H218V162')}</svg>`}
  const who=s=>Object.keys(put).find(i=>put[i]===s);
  function ui(){const o=q(),n=o.nm.length,full=Object.keys(put).length===n;tb.innerHTML=timerBar(MAX-miss,MAX,`ผังที่ ${Math.min(2,rd+1)} จาก 2 · ตรวจผิดได้อีก ${MAX-miss} ครั้ง`);
    bx.innerHTML=`<div style="position:relative">${svg(o)}${o.sl.map(s=>{const w=who(s),on=w!=null;return `<button data-m="p${s}" aria-label="${TRS[s]} ${on?o.nm[w]:'ว่าง'}" style="position:absolute;left:${TRX[s][0]/3.2}%;top:${TRX[s][1]/2.14}%;width:28.75%;height:23.4%;min-height:46px;padding:2px;border-radius:9px;line-height:1.25;font:inherit;border:2px ${on?'solid':'dashed'} ${on?'#f3dfb6':'rgba(255,240,210,.8)'};background:${on?'#f6ead0':sel!=null?'rgba(255,236,190,.34)':'rgba(40,24,12,.45)'};color:${on?'#2c1c0e':'#fff3dc'}"><small style="display:block;font-size:12px">${TRS[s]} ${TRA[s]}</small><b style="font-size:16px">${on?o.nm[w]:'?'}</b></button>`}).join('')}</div>
     <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0">${o.nm.map((t,i)=>`<button class="act ${sel===i?'on':''}" data-m="n${i}" aria-pressed="${sel===i}" style="margin:0;width:100%;min-height:46px;padding:4px;text-align:center;${sel===i?'outline:2px solid var(--lamp);':''}opacity:${put[i]!=null&&sel!==i?.55:1}">${t}</button>`).join('')}</div>
     <p style="margin:6px 0 4px"><b>${o.lie>=0?`${WHO}เล่าว่า หนึ่งข้อในนี้จำผิด`:`${WHO}เล่าว่า`}</b></p><div style="display:grid;grid-template-columns:1fr 1fr;gap:5px">${o.st.map((s,i)=>`<button data-m="s${i}" aria-pressed="${cut.includes(i)}" style="min-height:46px;text-align:left;padding:5px 8px;font:inherit;font-size:14.5px;line-height:1.35;border-radius:7px;border:1px solid var(--line);background:rgba(255,255,255,.05);color:inherit;${cut.includes(i)?'text-decoration:line-through;opacity:.5':''}">${i+1}. ${s.t}</button>`).join('')}</div>
     <button class="act primary mgbig" style="width:100%;margin-top:8px" data-m="chk" ${full?'':'disabled'}>ตรวจผัง<small>${full?'บอกว่าขัดกับคำบอกเล่ากี่ข้อ':'วางให้ครบทุกคนก่อน'}</small></button>`;mm.textContent=msg||(sel!=null?'แตะที่ว่างในผังเพื่อวาง'+q().nm[sel]:'แตะชื่อ แล้วแตะที่ว่างในผัง')}
  c.act=m=>{if(c.over)return;const o=q(),i=+m.slice(1);
    if(m==='chk'){if(Object.keys(put).length!==o.nm.length)return;const at=o.nm.map((_,k)=>put[k]),w=trBad(o,at);if(at.every((s,k)=>s===o.at[k])){env.sfx('clue');rd++;put={};sel=null;cut=[];if(rd>=2){rd=1;return c.end('win')}msg='ผังแรกลงตัว บ้านหลังต่อไปมีป้าด้วย และมีหนึ่งข้อที่เล่าผิด';return ui()}
      miss++;env.sfx('bad');msg=o.lie>=0?`ผังนี้ขัดกับคำบอกเล่า ${w} ข้อ ผังที่ถูกจะขัดแค่ข้อเดียว`:`ผังนี้ขัดกับคำบอกเล่า ${w} ข้อ`;if(miss>=MAX){ui();return c.end('fail')}return ui()}
    msg='';if(m[0]==='s'){cut=cut.includes(i)?cut.filter(x=>x!==i):cut.concat(i);env.sfx('paper');return ui()}
    if(m[0]==='n'){if(!o.nm[i])return;sel=sel===i?null:i;env.sfx('click');return ui()}
    if(m[0]==='p'){if(!o.sl.includes(i))return;const w=who(i);if(sel==null){if(w==null)return;sel=+w;delete put[w];env.sfx('click');return ui()}const from=put[sel];if(w!=null&&+w!==sel){if(from!=null)put[w]=from;else delete put[w]}put[sel]=i;sel=null;env.sfx('paper');ui()}};
  ui();c.state=()=>({type:'tree',rd,miss,max:MAX,sel,put:JSON.stringify(put),cut:cut.join(),over:c.over,key:JSON.stringify(Q)});c._Q=Q;
  c.solve=stay=>{let z=0;while(!c.over&&z++<4){const o=q();put={};o.at.forEach((s,k)=>put[k]=s);c.act('chk')}if(!stay)c.ok()};c.fail=stay=>{if(!c.over)c.end('fail');if(!stay)c.ok()};return c}

// ทาบตรา: หมุนแผ่นใส (น้ำเงิน) ให้ทับตราเก่า (แดง) แล้วแตะกลีบที่ไม่เหมือนกัน หรือกดว่าเหมือนกันทุกเส้น
// cfg {rounds,time,miss,items:[ชื่อเอกสาร],diff:[1=ตราเก่ายังไม่บิ่น 0=บิ่นเหมือนกัน],chip:กลีบที่บิ่น 0-7 (0 บน ตามเข็ม)}
function seal(el,sp,env){const R=rng(sp.seed),L=sp.lvl,cf=sp.cfg||{},IT=cf.items||['ใบที่หนึ่ง','ใบที่สอง','ใบที่สาม'],DF=cf.diff||[0,1,1],N=cf.rounds||IT.length,CH=cf.chip==null?6:cf.chip,total=((cf.time||80)-7*L)*1000,MAX=Math.max(2,(cf.miss||4)-(L>=2?1:0)),W=320,H=250,CX=160,CY=126,RR=104,TOL=3.2;
  const norm=a=>((a+180)%360+360)%360-180;
  // มุมของแผ่นใสห่างจากตราเก่าเป็นผลคูณของ 4 องศาเสมอ ปุ่มหมุนทีละ 4 จึงลงตัวพอดี
  const Q=[...Array(N)].map((_,i)=>{const ref=Math.round((R()*2-1)*80)+(i?160:20),off=(R()<.5?-1:1)*4*(10+Math.floor(R()*(18+4*L))),pool=shuffle([0,1,2,3,4,5,6,7].filter(k=>k!==CH),R);return{ref:norm(ref),start:norm(ref+off),d:DF[i%DF.length],faint:pool.slice(0,2+(L>1?1:0)),blot:[...Array(5)].map(()=>[R()*W,R()*H,3+R()*9])}});
  let rd=0,ang=Q[0].start,lock=0,near=0,miss=0,left=total,msg='',hit=null,flash=null,drag=null;const c=base(el,sp,env),q=()=>Q[Math.min(rd,N-1)];
  shell(el,sp,`${calmBtn()}<div class="mgt"></div><canvas class="mgcv" style="touch-action:none;cursor:grab" aria-label="ตราเก่าในเอกสาร กับแผ่นใสที่วางทับ"></canvas><div class="mgrun"><button class="act" data-m="l">หมุนไปซ้าย</button><button class="act" data-m="r">หมุนไปขวา</button></div><p class="mgmsg" aria-live="polite"></p><button class="act primary mgbig" data-m="same">เหมือนกันทุกเส้น<small></small></button>`);
  const cv=el.querySelector('.mgcv'),g=hidpi(cv,W,H),tb=el.querySelector('.mgt'),mm=el.querySelector('.mgmsg'),sb=el.querySelector('[data-m=same]'),br=['l','r'].map(k=>el.querySelector(`[data-m=${k}]`));
  const P=(r,a)=>[r*Math.sin(a),-r*Math.cos(a)];
  function petal(G,k,cut){const a=k*Math.PI/4,w=.34,b=P(24,a),t=P(80,a),l=P(54,a-w),r=P(54,a+w);G.beginPath();
    if(!cut){G.moveTo(b[0],b[1]);G.quadraticCurveTo(l[0],l[1],t[0],t[1]);G.quadraticCurveTo(r[0],r[1],b[0],b[1])}
    else{const x=P(50,a-.23),y=P(57,a-.07),z=P(48,a+.06),v=P(54,a+.23),l2=P(40,a-.3),r2=P(40,a+.3);G.moveTo(b[0],b[1]);G.quadraticCurveTo(l2[0],l2[1],x[0],x[1]);G.lineTo(y[0],y[1]);G.lineTo(z[0],z[1]);G.lineTo(v[0],v[1]);G.quadraticCurveTo(r2[0],r2[1],b[0],b[1])}
    G.stroke();G.beginPath();const m=P(cut?42:62,a);G.moveTo(b[0],b[1]);G.lineTo(m[0],m[1]);G.stroke()}
  function mark(G,col,o){G.save();G.strokeStyle=col;G.fillStyle=col;G.lineCap='round';G.lineJoin='round';G.lineWidth=3;[RR,RR-6].forEach((r,i)=>{G.lineWidth=i?1.4:3.2;G.beginPath();G.arc(0,0,r,0,7);G.stroke()});G.lineWidth=2.6;
    for(let k=0;k<8;k++){G.globalAlpha=(o.faint||[]).includes(k)?.34:1;petal(G,k,o.cut&&k===CH)}G.globalAlpha=1;
    G.beginPath();G.arc(0,0,17,0,7);G.stroke();G.beginPath();G.moveTo(-10,6);G.lineTo(-3,-6);G.lineTo(2,1);G.lineTo(5,-3);G.lineTo(11,6);G.stroke();
    // เครื่องหมายบอกทิศบนวงขอบ บนสามขีด ล่างหนึ่งจุด ขวาสองจุด
    [[-.13,2],[0,3.6],[.13,2],[Math.PI,3],[1.48,2.2],[1.66,2.2]].forEach(([a,r])=>{const z=P(91,a);G.beginPath();G.arc(z[0],z[1],r,0,7);G.fill()});G.restore()}
  function draw(){const z=q();g.clearRect(0,0,W,H);g.fillStyle='#e9dcbd';g.fillRect(0,0,W,H);g.strokeStyle='rgba(70,90,130,.22)';g.lineWidth=1;for(let y=16;y<H;y+=19){g.beginPath();g.moveTo(8,y);g.lineTo(W-8,y);g.stroke()}g.fillStyle='rgba(120,90,50,.10)';z.blot.forEach(b=>{g.beginPath();g.arc(b[0],b[1],b[2],0,7);g.fill()});
    g.save();g.translate(CX,CY);g.rotate(z.ref*Math.PI/180);mark(g,'#b3392f',{cut:!z.d,faint:z.faint});g.restore();
    const dx=lock?0:7,dy=lock?0:-5;g.save();g.globalAlpha=lock?.62:.8;g.translate(CX+dx,CY+dy);if(!lock){g.fillStyle='rgba(190,220,240,.20)';g.beginPath();g.arc(0,0,RR+7,0,7);g.fill();g.strokeStyle='rgba(60,90,120,.35)';g.lineWidth=1;g.stroke()}g.rotate(ang*Math.PI/180);mark(g,'#23508f',{cut:1});g.restore();
    if(flash){const a=(flash.k*45+z.ref)*Math.PI/180,p=P(66,a);g.strokeStyle=flash.ok?'#2f7d4f':'#c0392b';g.lineWidth=3;g.beginPath();g.arc(CX+p[0],CY+p[1],22,0,7);g.stroke()}}
  function ui(){const s=Math.max(0,Math.ceil(left/1000/TS()));tb.innerHTML=timerBar(CALM?MAX-miss:left,CALM?MAX:total,'ใบที่ '+Math.min(rd+1,N)+'/'+N+' · '+IT[Math.min(rd,N-1)]+(CALM?'':' · เหลือ '+s+' วินาที'));
    const d=Math.abs(norm(ang-q().ref));mm.textContent=msg||(lock?'ทับกันพอดีแล้ว แตะกลีบที่ไม่เหมือนกัน หมึกจางไม่นับ':d<=16?'ใกล้แล้ว อีกนิดเดียว':'ดูจุดสามจุดบนขอบตรา หมุนให้ไปอยู่ที่เดียวกัน');
    sb.disabled=!lock||!!flash;sb.querySelector('small').textContent=lock?'ผิดได้อีก '+Math.max(0,MAX-miss)+' ครั้ง':'ต้องหมุนให้ทับกันก่อน';br.forEach(b=>b.disabled=!!lock)}
  function snap(){if(lock||c.over)return;if(Math.abs(norm(ang-q().ref))<=TOL){ang=q().ref;lock=1;msg='';env.sfx('click');draw();ui()}}
  function answer(ok,k){if(flash||c.over)return;if(ok){flash={k:k==null?CH:k,ok:1,t:k==null?350:700};msg=k==null?'ใช่ เหมือนกันทุกเส้น':'ใช่ ตรงนี้ใบเก่ายังเต็มกลีบ';env.sfx('paper')}else{miss++;env.sfx('bad');flash=k==null?{k:0,ok:0,t:1}:{k,ok:0,t:600};msg=miss>=MAX?'':k==null?'ยังมีหนึ่งกลีบที่ไม่เหมือนกัน':'กลีบนี้เหมือนกัน แค่หมึกจางหรือซ้อนกันพอดี';if(miss>=MAX){draw();return c.end('fail')}}draw();ui()}
  function next(){const ok=flash.ok;flash=null;if(ok){rd++;if(rd>=N){draw();return c.end('win')}lock=0;ang=q().start;msg=''}draw();ui()}
  const pos=e=>{const b=cv.getBoundingClientRect();return[(e.clientX-b.left)*W/b.width-CX,(e.clientY-b.top)*H/b.height-CY]};
  function tap(x,y){if(!lock||flash||c.over)return;const r=Math.hypot(x,y);if(r<26||r>98){msg='แตะตรงกลีบบัวที่คิดว่าต่าง';return ui()}const a=Math.atan2(x,-y)*180/Math.PI-q().ref,k=((Math.round(a/45)%8)+8)%8;answer(!!q().d&&k===CH,k)}
  cv.onpointerdown=e=>{if(c.over)return;e.preventDefault();const [x,y]=pos(e);if(lock)return tap(x,y);drag={a:Math.atan2(x,-y),s:ang};try{cv.setPointerCapture(e.pointerId)}catch(_){}};
  cv.onpointermove=e=>{if(!drag||lock||c.over)return;const [x,y]=pos(e);ang=norm(drag.s+(Math.atan2(x,-y)-drag.a)*180/Math.PI);msg='';draw();ui()};
  cv.onpointerup=cv.onpointercancel=()=>{if(!drag)return;drag=null;snap()};
  c.act=m=>{if(c.over)return;if(m==='calm'){calmFlip(el);msg=CALM?'ไม่จับเวลา นับแค่ครั้งที่แตะผิด':'';return ui()}
    if((m==='l'||m==='r')&&!lock&&!flash){ang=norm(ang+(m==='l'?-4:4));msg='';env.sfx('click');draw();ui();return snap()}
    if(m==='same'&&lock&&!flash)return answer(!q().d)};
  let k=0;c.loop(dt=>{if(flash){flash.t-=dt;if(flash.t<=0)next()}else if(!CALM){left-=dt;if(left<=0){left=0;ui();return c.end('fail')}}
    if(!lock&&!flash&&drag){near=Math.abs(norm(ang-q().ref))<=TOL?near+dt:0;if(near>380){near=0;drag=null;snap()}}if(++k%10===0)ui()});draw();ui();
  c.state=()=>({type:'seal',rd,of:N,off:Math.round(norm(ang-q().ref)*10)/10,lock,d:q().d,miss,max:MAX,left:Math.round(left),calm:CALM,over:c.over,flash:!!flash,at:(()=>{const p=P(62,(CH*45+q().ref)*Math.PI/180);return[(CX+p[0])/W,(CY+p[1])/H]})()});
  c.solve=stay=>{let z=0;while(!c.over&&z++<N+2){if(flash)next();if(c.over)break;ang=q().ref;lock=1;answer(true,q().d?CH:null);if(flash)next()}if(!stay)c.ok()};c.fail=stay=>{if(!c.over)c.end('fail');if(!stay)c.ok()};return c}

// ---------- เรียงโคม: หย่อนกรวดระหว่างโคมสองดวงให้สลับที่ จนอ่านเป็นคำ ลมสลับคู่ที่สั่นให้เองเป็นระยะ (s42) ----------
function lamp(el,sp,env){const R=rng(sp.seed),L=sp.lvl,cf=sp.cfg||{},RD=cf.rounds||[{w:['โค','ม'],say:'เรียงให้อ่านว่า โคม'},{w:['ล','อ','ย'],say:'เรียงให้อ่านว่า ลอย'},{w:['แ','ม่','น้ำ'],say:'เรียงให้อ่านว่า แม่น้ำ'}],N=RD.length,W=320,H=236,total=((cf.time||80)-7*L)*1000,EX=Math.max(1,(cf.extra||4)-L),SW=520,WARN=2600,EVERY=8200-900*L;
  const inv=a=>{let n=0;for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)if(a[i]>a[j])n++;return n};
  // ลำดับเริ่มต้องไม่ถูกอยู่แล้ว และต้องสลับอย่างน้อยครึ่งหนึ่งของที่ยากที่สุด
  const Q=RD.map(r=>{const n=r.w.length,mx=n*(n-1)/2;let a,k=0;do{a=shuffle([...Array(n).keys()],R)}while(++k<60&&(inv(a)<Math.max(1,Math.ceil(mx/2))||inv(a)===mx));if(!inv(a))a.reverse();return a});
  let rd=0,ord=Q[0].slice(),peb=inv(ord)+EX,left=total,sw=null,gust=null,wait=5200,done=0,msg='',t=0,used=0;const rip=[];const c=base(el,sp,env),wd=()=>RD[Math.min(rd,N-1)].w;
  shell(el,sp,`${calmBtn()}<div class="mgt"></div><p class="mgfind" aria-live="polite" style="margin:4px 0;font-weight:600"></p><canvas class="mgcv" style="touch-action:manipulation;cursor:pointer" aria-label="โคมลอยเรียงกันบนผิวน้ำ"></canvas><div class="mglp" style="display:grid;gap:6px;margin-top:8px"></div><p class="mgmsg" aria-live="polite" style="min-height:3em"></p>`);
  const cv=el.querySelector('.mgcv'),g=hidpi(cv,W,H),bx=el.querySelector('.mglp'),X=i=>W*(i+.5)/ord.length,Y=i=>132+Math.sin(i*1.4+rd)*9;
  const dots=[...Array(26)].map(()=>[R()*W,54+R()*34,.6+R()*1.5,R()*6]),stars=[...Array(34)].map(()=>[R()*W,R()*40,.4+R()*.8,R()*6]);
  const text=()=>ord.map(i=>wd()[i]).join('');
  function glow(x,y,r,a){const q=g.createRadialGradient(x,y,1,x,y,r);q.addColorStop(0,`rgba(255,214,130,${a})`);q.addColorStop(1,'rgba(255,150,50,0)');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)}
  function lan(x,y,s,ch,hot){const w=23*s,h=29*s;glow(x,y,62*s,hot?.62:.4);
    g.globalAlpha=.30;const q=g.createLinearGradient(0,y+h+6,0,y+h+50);q.addColorStop(0,'#ffcf80');q.addColorStop(1,'rgba(255,170,70,0)');g.fillStyle=q;for(let k=0;k<5;k++){const o=Math.sin(t/300+k*1.3+x)*4;g.fillRect(x-w*.7+o,y+h+8+k*8,w*1.4,4)}g.globalAlpha=1;
    g.fillStyle='#4a2c14';g.beginPath();g.ellipse(x,y+h+3,w+7,6,0,0,7);g.fill();g.fillStyle='#2f6b42';for(let k=-3;k<=3;k++){g.beginPath();g.ellipse(x+k*8*s,y+h+1,7,3.4,k*.25,0,7);g.fill()}
    const p=g.createRadialGradient(x,y+h*.35,3,x,y,h*1.25);p.addColorStop(0,'#fff6d8');p.addColorStop(.6,'#ffd993');p.addColorStop(1,'#e89a48');g.fillStyle=p;g.beginPath();g.moveTo(x-w*.8,y-h);g.quadraticCurveTo(x-w*1.22,y,x-w*.8,y+h);g.lineTo(x+w*.8,y+h);g.quadraticCurveTo(x+w*1.22,y,x+w*.8,y-h);g.closePath();g.fill();g.strokeStyle='rgba(120,66,20,.4)';g.lineWidth=1;for(const k of[-.5,0,.5]){g.beginPath();g.moveTo(x-w,y+h*k);g.quadraticCurveTo(x,y+h*k+4,x+w,y+h*k);g.stroke()}
    g.fillStyle='#6a3a18';g.fillRect(x-w*.8,y-h-3,w*1.6,4);g.fillRect(x-w*.8,y+h-1,w*1.6,4);g.fillStyle='#2a1608';g.font=font(Math.round(26*s),'bold');g.textAlign='center';g.textBaseline='middle';g.fillText(ch,x,y+2);g.textBaseline='alphabetic';g.textAlign='left'}
  function draw(){let q=g.createLinearGradient(0,0,0,92);q.addColorStop(0,'#101c44');q.addColorStop(1,'#3a568c');g.fillStyle=q;g.fillRect(0,0,W,92);stars.forEach(s=>{g.globalAlpha=.4+.4*Math.sin(t/700+s[3]);g.fillStyle='#fff';g.fillRect(s[0],s[1],s[2],s[2])});g.globalAlpha=1;
    g.fillStyle='#fff8e4';g.beginPath();g.arc(256,26,11,0,7);g.fill();g.fillStyle='#1c2c56';g.beginPath();g.moveTo(0,70);for(let i=0;i<=16;i++)g.lineTo(i*20,60+Math.sin(i*.9)*8+Math.sin(i*2.1)*3);g.lineTo(W,92);g.lineTo(0,92);g.fill();
    q=g.createLinearGradient(0,82,0,H);q.addColorStop(0,'#2c4a80');q.addColorStop(.4,'#152a58');q.addColorStop(1,'#0a1432');g.fillStyle=q;g.fillRect(0,82,W,H-82);for(let i=0;i<22;i++){const y=88+i*6.8,x=((i*61+t/(38+i*2))%(W+80))-60;g.fillStyle=`rgba(180,206,255,${.05+.04*(i%3)})`;g.fillRect(x,y,34+i*2,1.2)}for(let k=0;k<7;k++){g.fillStyle='rgba(255,244,214,.16)';g.fillRect(250+Math.sin(t/420+k)*5-6,90+k*9,14,2)}
    dots.forEach(d=>{const x=(d[0]+t/900*d[2]*3)%W;glow(x,86+d[2]*5,7+d[2]*2,.5);g.fillStyle='#ffe2a0';g.fillRect(x-1,84+d[2]*5,2.4,3.4)});
    rip.forEach(r=>{for(let k=0;k<3;k++){const rr=r.a*.075-k*11;if(rr<=2)continue;g.strokeStyle=`rgba(220,234,255,${Math.max(0,.6-r.a/1100-k*.12)})`;g.lineWidth=1.6;g.beginPath();g.ellipse(r.x,r.y,rr,rr*.34,0,0,7);g.stroke()}});
    if(gust){const p=gust.t/WARN;g.strokeStyle='rgba(224,236,255,.5)';g.lineWidth=1.3;for(let k=0;k<5;k++){const x=((t/3+k*83)%(W+120))-90,y=96+k*17;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+24,y-6,x+44,y+6,x+72,y-1);g.stroke()}const a=X(gust.i),b=X(gust.i+1),y=Y(gust.i)-46;g.strokeStyle='#bfe0ff';g.lineWidth=2.4;g.beginPath();g.arc((a+b)/2,y+22,(b-a)/2,Math.PI*1.12,Math.PI*(1.12+.76*p));g.stroke()}
    const n=ord.length,s=n>4?.86:1,up=done?Math.min(1,(1-done/1300)):0,P=ord.map((id,i)=>{let x=X(i),y=Y(i);if(sw&&(i===sw.i||i===sw.i+1)){const o=i===sw.i?sw.i+1:sw.i,e=1-Math.min(1,sw.t/SW),k=e*e*(3-2*e);x=X(o)+(X(i)-X(o))*k;y=Y(o)+(Y(i)-Y(o))*k+(i===sw.i?-1:1)*Math.sin(k*Math.PI)*22}if(gust&&(i===gust.i||i===gust.i+1))x+=Math.sin(t/42+i)*2.2;return[id,x,y+Math.sin(t/620+i*1.7)*2.6-up*16]});
    P.sort((a,b)=>a[2]-b[2]).forEach(p=>lan(p[1],p[2],s,wd()[p[0]],done>0));
    if(!done)for(let i=0;i<n-1;i++){const x=(X(i)+X(i+1))/2;g.fillStyle='rgba(220,232,250,.85)';g.beginPath();g.ellipse(x,206,8,5.4,0,0,7);g.fill();g.fillStyle='rgba(60,76,110,.5)';g.beginPath();g.ellipse(x+1,208,6,2.6,0,0,7);g.fill()}
    for(let i=0;i<N;i++){g.fillStyle=i<rd||(i===rd&&done)?'#8ff0bc':'rgba(255,255,255,.3)';g.beginPath();g.arc(12+i*13,12,4,0,7);g.fill()}}
  const lock=()=>!!sw||done>0||!!c.over;
  function ui(){const s=Math.max(0,Math.ceil(left/1000/TS())),n=ord.length;el.querySelector('.mgt').innerHTML=timerBar(CALM?total:left,total,'ก้อนกรวดเหลือ '+peb+(CALM?' · ไม่มีลม':' · เหลือ '+s+' วินาที'));el.querySelector('.mgfind').textContent=RD[Math.min(rd,N-1)].say;
    if(bx.childElementCount!==n-1){bx.style.gridTemplateColumns=`repeat(${n-1},1fr)`;bx.innerHTML=[...Array(n-1)].map((_,i)=>`<button class="act" data-m="g${i}" style="display:block;min-height:48px;margin:0;padding:4px 2px;text-align:center;font-size:13px;line-height:1.25"></button>`).join('')}
    [...bx.children].forEach((b,i)=>{b.disabled=lock();b.innerHTML=`สลับ<br>${esc(wd()[ord[i]])} กับ ${esc(wd()[ord[i+1]])}`});
    el.querySelector('.mgmsg').textContent=msg||(gust?'ลมมาแล้ว คู่ที่สั่นจะสลับกันเอง ถ้าเป็นคู่ที่อยากสลับอยู่แล้ว รอได้เลย':'ตอนนี้อ่านว่า '+text())}
  const solved=()=>ord.every((v,i)=>v===i)||text()===wd().join('');
  function move(i,wind){const a=ord[i];ord[i]=ord[i+1];ord[i+1]=a;sw={i,t:SW};rip.push({x:(X(i)+X(i+1))/2,y:178,a:wind?300:0});env.sfx(wind?'whoosh':'click');msg='';draw();ui()}
  function settle(){sw=null;if(solved()){done=1300;gust=null;msg=RD[rd].ok||'อ่านได้แล้ว';env.sfx('paper');return ui()}if(peb<=0){draw();return c.end('fail')}ui()}
  function next(){done=0;rd++;if(rd>=N){rd=N-1;draw();return c.end('win')}ord=Q[rd].slice();peb=inv(ord)+EX;wait=5200;msg='';draw();ui()}
  function drop(i){if(lock()||peb<=0||i<0||i>=ord.length-1)return;used=1;peb--;if(gust&&Math.abs(gust.i-i)<2)gust=null,wait=EVERY;move(i)}
  c.act=m=>{if(c.over)return;if(m==='calm'){calmFlip(el);gust=null;msg=CALM?'ไม่จับเวลา ไม่มีลม นับแค่ก้อนกรวด':'';draw();return ui()}if(m[0]==='g')drop(+m.slice(1))};
  cv.onpointerdown=e=>{const b=cv.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*W;let k=0;for(let i=1;i<ord.length-1;i++)if(Math.abs((X(i)+X(i+1))/2-x)<Math.abs((X(k)+X(k+1))/2-x))k=i;drop(k)};
  let k=0;c.loop(dt=>{t+=dt;for(let i=rip.length-1;i>=0;i--)if((rip[i].a+=dt)>1000)rip.splice(i,1);
    if(done){done-=dt;if(done<=0)next()}else{if(sw){sw.t-=dt;if(sw.t<=0)settle()}if(!CALM&&!c.over){left-=dt;if(left<=0){left=0;ui();return c.end('fail')}
      // ลมทำให้ห่างคำตอบ จะได้กรวดคืนหนึ่งก้อน เกมไม่มีทางตันเพราะลม
      if(gust){gust.t+=dt;if(gust.t>=WARN&&!sw){const i=gust.i,b=inv(ord);gust=null;wait=EVERY;move(i,1);if(inv(ord)>b)peb++;ui()}}else if((wait-=dt)<=0&&!sw){gust={i:R()*(ord.length-1)|0,t:0};ui()}}}
    if(c.over)return;draw();if(++k%12===0)ui()});draw();ui();
  c.state=()=>({type:'lamp',rd,of:N,ord:ord.slice(),peb,inv:inv(ord),left:Math.round(left),gust:gust?gust.i:-1,busy:lock(),used,calm:CALM,over:c.over});
  c.solve=stay=>{while(!c.over){done=0;ord=[...ord.keys()];next()}if(!stay)c.ok()};c.fail=stay=>{if(!c.over)c.end('fail');if(!stay)c.ok()};return c}

const TYPES={lamp,seal,tree,drum,maze,hush,beam,reel,take,face,gap,berth,shunt,punch,wake,dunk,stub,wire,type,draft,film,dig,hold,lock,tear,cctv,safe,talk,cipher,feed,sync,run,line,splice,flow,knock,breath,shade};
window.MG={NAMES,INSTR,TYPES,hushPlan,hushBoards,mazeMake,drumMake,treeMake,trBad,beamMake,beamGo,beamMin,reelMake,rlLe,takeMake,TKN,faceMake,faceSvg,shSolve,brSolve,gapMake,gapAt,rng,mount(el,sp,env){return TYPES[sp.type](el,sp,env)}};
})();
