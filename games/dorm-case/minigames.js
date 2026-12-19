// มินิเกมห้าแบบ ใช้ได้ทุกตอน: เอนจิน (game.js) เรียก MG.mount(el, spec, env) ดู SEASONS.md หัวข้อ "มินิเกม"
// spec = {type, title, intro?, cfg, seed, lvl(0-2 ตามค่าถูกจับตา), risk, skip:{l,c}, win:{c}, fail:{c}, who?, held:[{id,t,d}]}
// env = {done(r,info) r='win'|'fail'|'skip' info=ข้อมูลเสริมของแบบนั้น (ถอดรหัส: {hints}), sfx(name), scene(ctx,id,t,night)} · sp.hl ป้ายราคาคำใบ้ (ถอดรหัส)
// คืนตัวควบคุม {solve(stay), fail(stay), skip(), ok(), state()} ไว้ให้การทดสอบเล่นผ่านปุ่มจริง
// เวลาทุกอย่างคูณด้วย window.__mgT (ค่าเริ่มต้น 1) ให้การทดสอบเร่งเวลาได้
(function(){
const rng=seed=>{let s=seed>>>0;return()=>{let t=(s=(s+0x6D2B79F5)>>>0);t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}};
const TS=()=>+window.__mgT||1,now=()=>performance.now();
const esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const shuffle=(a,r)=>{for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const NAMES={lock:'สะเดาะกุญแจ',tear:'ต่อกระดาษฉีก',cctv:'ไล่ภาพกล้องวงจรปิด',safe:'ถอดรหัสตู้เซฟ',talk:'ซักปากคำจับจังหวะ'};
const INSTR={lock:'แตะ “ดันเดือย” ตอนเข็มอยู่ในช่องสีเขียว ให้ครบทุกเดือยก่อนคนเดินมาถึง',
 tear:'แตะชิ้นกระดาษสองชิ้นเพื่อสลับที่ จนตัวหนังสือต่อกันอ่านได้ทั้งแผ่น',
 cctv:'เลื่อนดูทีละภาพ แตะบอกภาพที่มีคน และภาพที่เวลากระโดดข้ามจากภาพก่อนหน้า',
 safe:'อ่านหลักฐานที่น่าเกี่ยว แล้วกดรหัสให้ถูกก่อนจำนวนครั้งจะหมด',
 talk:'ดูท่าทางแล้วเลือกกดดัน ผ่อน หรือรอ กดดันผิดจังหวะ เขาจะปิดปาก'};
const WIN={lock:'เดือยตัวสุดท้ายเข้าที่ กลอนคลายออกโดยไม่มีเสียง',tear:'เศษกระดาษต่อกันเป็นแผ่นเดียว อ่านออกทุกบรรทัด',cctv:'คุณหยุดภาพไว้ตรงจุดที่ต้องการ แล้วจดเวลาไว้ทั้งสองจุด',safe:'ไฟเขียวขึ้น เสียงกลอนข้างในดังกริ๊ก',talk:'คุณรอจังหวะได้พอดี เขาเริ่มเล่าเอง'};
const FAIL={lock:'เสียงฝีเท้ามาถึงหัวมุม คุณต้องดึงเหล็กออกแล้วเดินออกมาเฉยๆ',tear:'ลมจากพัดลมพัดเศษกระดาษกระจาย คุณเก็บคืนได้ แต่หมดเวลาช่วงนี้',cctv:'คุณกดผิดจนจอค้าง เครื่องบันทึกรีสตาร์ตตัวเอง ต้องกลับมาดูใหม่',safe:'เครื่องร้องปี๊ดยาวแล้วล็อกตัวเองชั่วคราว',talk:'เขากอดอก “ไม่พูดอะไรแล้ว” แล้วลุกออกไป'};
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
const TYPES={lock,tear,cctv,safe,talk,cipher};
window.MG={NAMES,INSTR,TYPES,mount(el,sp,env){return TYPES[sp.type](el,sp,env)}};
})();
