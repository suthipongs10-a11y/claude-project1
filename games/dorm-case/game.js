// เอนจินเกม: อ่านเนื้อหาจาก window.CASES[id] (ไฟล์คดี caseN.js) ซีซันใหม่ = ไฟล์คดีใหม่ ดู SEASONS.md
(function(){
const CASES=window.CASES,ORDER=Object.keys(CASES),SLOTS=['เช้า','บ่าย','ค่ำ'];
let K,P,C,T,PLACES,N,SAVE,TOTAL,menu=false;
function load(id){K=CASES[id]||CASES[ORDER[0]];({P,C,T,PLACES,N}=K);SAVE=K.save;TOTAL=Object.keys(C).length;window.CASE=K;
  document.querySelector('h1').textContent=K.title;try{localStorage.setItem('dormcase_cur',K.id)}catch(e){}}
function endsOf(key){try{return JSON.parse(localStorage.getItem(key+'_ends')||'[]')}catch(e){return[]}}
let cur=ORDER[0];try{cur=localStorage.getItem('dormcase_cur')||cur}catch(e){}
load(cur);
const KN={obj:'วัตถุพยาน',doc:'เอกสาร',say:'คำให้การ'};
const fresh=()=>({v:2,day:1,slot:0,...K.start,...(K.carry?K.carry(endsOf):{}),clues:[],talk:Object.fromEntries(Object.keys(P).map(k=>[k,0])),place:{},flags:{},tab:'dorm',phase:'intro',last:null,end:null,node:null,after:null,scene:K.home||'ext',seen:0});
let S=fresh(),modal=null,fresh_clues=[];
const $=id=>document.getElementById(id),clamp=v=>Math.max(0,Math.min(100,v));
const has=c=>S.clues.includes(c),anyOf=a=>!a||a.some(has);
function save(){try{localStorage.setItem(SAVE,JSON.stringify(S))}catch(e){}}
function ends(add){let a=[];try{a=JSON.parse(localStorage.getItem(SAVE+'_ends')||'[]');if(add&&!a.includes(add)){a.push(add);localStorage.setItem(SAVE+'_ends',JSON.stringify(a))}}catch(e){}return a}
function apply(e){e=e||{};let out=[];const sg=n=>(n>0?'+':'')+n;
  if(e.money){S.money+=e.money;out.push('เงิน '+sg(e.money))}
  if(e.trust){S.trust=clamp(S.trust+e.trust);out.push('ความไว้ใจ '+sg(e.trust))}
  if(e.cond){S.cond=clamp(S.cond+e.cond);out.push('สภาพหอ '+sg(e.cond))}
  if(e.heat){S.heat=clamp(S.heat+e.heat);out.push('ถูกจับตา '+sg(e.heat));if(e.heat>=8){shake();SFX.play('sting')}}
  if(e.money<0)SFX.play('coin');if(e.trust<=-4)SFX.play('bad');
  [].concat(e.clue||[]).forEach(c=>{if(!has(c)){S.clues.push(c);fresh_clues.push(c);SFX.play('clue');out.push('ได้'+KN[C[c].k]+': '+C[c].t);if(C[c].boss){S.heat=clamp(S.heat+6);out.push('ถูกจับตา +6')}}});
  if(e.flag){const [k,v]=e.flag.split(':');S.flags[k]=v||1}
  if(e.lose){const n=S.heat>=50?2:S.heat>=20?1:0,lost=S.clues.filter(c=>C[c].carry).slice(0,n);
    if(lost.length){S.clues=S.clues.filter(c=>!lost.includes(c));S.flags.lostNames=lost.map(c=>'“'+C[c].t+'”').join(' และ ')}}
  return out.join(' · ')}
function shake(){const el=$('scene');el.classList.remove('shake');void el.offsetWidth;el.classList.add('shake')}
function stage(w){const a=T[w];if(S.talk[w]==null)S.talk[w]=0;let i=S.talk[w];while(a[i]&&a[i].lock===''&&a[i].cond&&!a[i].cond(S))i=++S.talk[w];return a[i]}
function enter(id,after){S.node=id;S.after=after;S.phase='node';const n=N[id](S);if(n.bg)S.scene=n.bg;if(n.sfx)SFX.play(n.sfx)}
function spend(title,text,delta){S.last={title,text,delta};S.slot++;modal=null;
  if(S.slot>=3){if(S.day<K.days)S.phase='dusk';else{S.phase='accuse';S.tab='file';S.last={title:'หมดเวลา',text:K.deadline,delta:''}}}
  save();render()}
function nextDay(){const rent=300+(S.trust>=60?300:S.trust>=40?150:0);let inc=rent-300,notes=['ค่าเช่าเข้า +'+rent,'ค่าน้ำค่าไฟ −300'];
  S.cond=clamp(S.cond-4);notes.push('ตึกเก่าทรุดลง สภาพหอ −4');
  if(S.cond<40){inc-=400;S.trust=clamp(S.trust-3);notes.push('หอทรุดโทรม ค่าซ่อมจุกจิก −400 ความไว้ใจ −3')}
  if(S.day>=3){S.trust=clamp(S.trust-2);notes.push('คดียังไม่คลี่ ผู้เช่ากังวล ความไว้ใจ −2')}
  S.money+=inc;if(S.money<0){S.trust=clamp(S.trust-5);notes.push('เงินติดลบ ค้างค่าไฟ ความไว้ใจ −5')}
  if(S.trust<=10)return finish({id:'empty'});
  S.day++;S.slot=0;S.scene=K.home||'ext';S.last={title:'คืนผ่านไป',text:'',delta:notes.join(' · ')};
  const m=K.morning[S.day];if(m)enter(m,'play');else S.phase='play';save();render()}
function pick(i){const n=N[S.node](S),c=n.choices[i];let r=typeof c.r==='function'?c.r(S):c.r;const d=apply(r[1]),nx=r[2];
  S.last={title:n.title,text:r[0],delta:d};
  if(nx&&nx.end)return finish({id:nx.end});
  // ต่อฉากเหตุการณ์: next เป็น {node:id} หรือฉากมี then(S) ที่คืน id ของฉากถัดไป
  const nn=nx!=='back'&&S.after!=='accuse'&&((nx&&nx.node)||(n.then&&n.then(S)));
  if(nn&&N[nn]){S.last.chain=1;enter(nn,S.after);save();render();return}
  if(nx==='back'||S.after==='accuse'){S.acc=null;S.phase='accuse';S.tab='file'}
  else if(S.after==='sleep')S.phase='sleep';else{S.phase='play';S.scene=K.home||'ext'}
  S.node=null;save();render()}
function talk(w){const st=stage(w);S.scene=P[w].scene;modal={who:w,st};render()}
const GATE=45,gated=w=>P[w].kind==='s'&&!P[w].outsider;
function answer(k){const {who,st}=modal,c=st[k];let fx={...c[2]},text=c[1];
  if(k==='p')fx.heat=(fx.heat||0)+3;
  if(k==='g'){if(fx.trust>0)fx.trust=Math.ceil(fx.trust/2);
    if(fx.clue&&gated(who)&&S.trust<GATE){fx={stay:1};text=P[who].name+'ยิ้มสุภาพแล้วเปลี่ยนเรื่อง คุณยังเป็นคนแปลกหน้าของที่นี่ ถามดีๆ จะได้ผลเมื่อความไว้ใจถึง '+GATE}}
  const d=apply(fx);if(!fx.stay)S.talk[who]++;
  SFX.play(P[who].phone?'ring':'talk');spend((P[who].phone?'โทรหา':'คุยกับ')+P[who].name,text,d)}
function stepOf(pl){const n=S.place[pl.id]||0,st=pl.steps[n];if(!st)return null;return Array.isArray(st)?{r:st}:st}
function inspect(id){SFX.play('search');const pl=PLACES.find(p=>p.id===id),st=stepOf(pl);S.place[id]=(S.place[id]||0)+1;S.scene=pl.scene;spend('ตรวจ'+pl.name,st.r[1],apply({clue:st.r[0]}))}
// ดูดวงจ่ายเงิน: K.hint={who,cost:number|S=>number,read(S,t),label?} ชี้ไปที่คนหรือสถานที่ที่ยังให้หลักฐานใหม่ได้ วันละครั้ง
const hintCost=()=>{const c=K.hint.cost;return typeof c==='function'?c(S):c};
function cluesOf(st,w){const g=st.g&&st.g[2]&&st.g[2].clue,p=st.p&&st.p[2]&&st.p[2].clue;
  return [].concat(g&&!(gated(w)&&S.trust<GATE)?g:[],p||[]).filter(c=>C[c]&&!has(c))}
// ค่าของหลักฐาน = หลักฐานแถบสีนับ 3 อื่นๆ นับ 1 บวกครึ่งหนึ่งของค่าหลักฐานที่มันเปิดทางให้ (ลึกสองชั้น) ที่ผู้เล่นยังไม่มี
let OPENS=null;
function opens(){if(OPENS&&OPENS.k===K)return OPENS.m;const m={},gv=st=>[].concat(st.g&&st.g[2]&&st.g[2].clue||[],st.p&&st.p[2]&&st.p[2].clue||[]);
  const link=(need,list,i)=>{if(!need)return;const e={need,out:[...new Set(list.slice(i).flatMap(gv))]};need.forEach(c=>(m[c]=m[c]||[]).push(e))};
  Object.values(T).forEach(a=>a.forEach((st,i)=>link(st.need,a,i)));
  PLACES.forEach(p=>{const a=p.steps.map(st=>{const r=Array.isArray(st)?st:st.r;return{need:Array.isArray(st)?null:st.need,g:[0,0,{clue:r[0]}]}});link(p.need,a,0);a.forEach((st,i)=>link(st.need,a,i))});
  OPENS={k:K,m};return m}
function hintTarget(){let best=null,top=-Infinity;const m=opens(),w=c=>C[c]&&!has(c)?(C[c].boss||C[c].hand?3:1):0;
  // นับเฉพาะทางที่ยังปิดอยู่ ทางที่หลักฐานอื่นเปิดไว้แล้วไม่นับซ้ำ
  const val=(c,d)=>{if(!w(c))return 0;if(!d)return w(c);const xs=new Set();(m[c]||[]).forEach(e=>!anyOf(e.need)&&e.out.forEach(x=>x!==c&&xs.add(x)));
    return w(c)+[...xs].reduce((a,x)=>a+val(x,d-1)/2,0)};
  const add=(kind,id,name,cs,d)=>cs.forEach(c=>{const v=val(c,2)-d;if(v>top){top=v;best={kind,id,name,clue:c}}});
  PLACES.forEach(pl=>{if(!anyOf(pl.need))return;const st=stepOf(pl);if(!st||!anyOf(st.need)||(st.gone&&st.gone(S)))return;
    add('ins',pl.id,pl.name,[].concat(st.r[0]||[]).filter(c=>C[c]&&!has(c)),0)});
  Object.keys(P).forEach(w=>{const p=P[w];if(w===K.hint.who||(p.show&&!p.show(S)))return;
    if(p.avail&&![0,1,2].some(slot=>p.avail({...S,slot})))return;if(gated(w)&&S.trust<25)return;
    const a=T[w];for(let i=S.talk[w]||0,d=0;i<a.length;i++,d++){const st=a[i];
      if(st.lock===''&&st.cond&&!st.cond(S))continue;
      if((st.until&&S.day>st.until)||!anyOf(st.need)||(st.cond&&!st.cond(S)))break;
      const cs=cluesOf(st,w);if(cs.length){add('talk',w,p.name,cs,d);break}}});
  return best}
function hintWhy(){const h=K.hint,p=P[h.who];if(S.phase!=='play')return'-';if(+S.flags.hintDay===S.day)return 'วันนี้เปิดไพ่ไปแล้ว พรุ่งนี้ค่อยมาใหม่';
  if(S.day>=K.days&&S.slot>=2)return 'คืนนี้ต้องชี้ตัวแล้ว ไพ่ช่วยอะไรไม่ได้';if(p.avail&&!p.avail(S))return p.lock(S);if(S.money<hintCost())return 'เงินไม่พอค่าครู';if(!hintTarget())return 'ไพ่ไม่มีอะไรจะบอกแล้ว';return ''}
function hint(){if(hintWhy())return;const t=hintTarget(),cost=hintCost();S.flags.hintDay=S.day;S.flags.hintTo=t.id;
  SFX.play('paper');S.scene=P[K.hint.who].scene;S.tab='dorm';spend(K.hint.title||('ให้'+P[K.hint.who].name+'เปิดไพ่'),K.hint.read(S,t),apply({money:-cost}))}
function manage(k){S.scene=K.home||'ext';
  if(k==='fix')spend('ซ่อมแซมหอ','คุณเปลี่ยนหลอดไฟทางเดิน อุดรอยรั่วบนดาดฟ้า และทาสีราวบันไดใหม่',apply({money:-800,cond:12,trust:3}));
  else if(k==='meal')spend('ทำกับข้าวเลี้ยงผู้เช่า','คุณยืมครัวป้าศรีทำแกงหม้อใหญ่ ตั้งโต๊ะที่ลานหอ คนที่ไม่เคยคุยกันได้นั่งกินข้าวด้วยกัน และมีคนเริ่มเรียกชื่อคุณ',apply({money:-400,trust:8}));
  else if(k==='rent')spend('ตามเก็บค่าเช่าค้าง','คุณเคาะประตูทีละห้อง ได้เงินมาบ้าง แต่ไม่มีใครยิ้มให้',apply({money:1500,trust:-6}));
  else spend('ทำตัวเงียบๆ หนึ่งช่วง',K.lowText,apply({heat:-12,trust:2}))}
function accuse(w){S.acc=w;const r=K.accuse(S,w);if(r.node){enter(r.node,'accuse');save();render()}else finish({id:r.end,who:r.who})}
function verdict(e){const t=K.truth,a=S.acc,n=w=>P[w].name,h=K.cnt(S,'hand'),b=K.cnt(S,'boss'),why=(K.why||{})[e.id]||'';
  if(!a)return['bad','ยังไม่ได้ชี้ตัวใคร','คดีจบก่อนที่คุณจะได้ชี้ตัว '+why];
  if(a===t.boss){
    if(K.good.includes(e.id))return['ok','ชี้ถูกตัว',`${n(t.boss)}คือ${t.bossRole} ส่วน${n(t.hand)}คือ${t.handRole} คุณมีหลักฐานพอเอาผิดได้ทั้งคู่`];
    if(b<4)return['half','ชี้ถูกตัว แต่หลักฐานไม่พอ',`${n(a)}คือ${t.bossRole}จริง แต่คุณมีหลักฐานที่ชี้ถึงเขาแค่ ${b} ชิ้น ต้องมีอย่างน้อย 4 ชิ้น`];
    return['half','ชี้ถูกตัว แต่เอาผิดไม่สำเร็จ',`${n(a)}คือ${t.bossRole}จริง และหลักฐานของคุณก็พอ ${why}`]}
  if(a===t.hand)return h>=4?['half','ชี้ถูกครึ่งเดียว',`${n(a)}คือ${t.handRole}จริง แต่ยังมี${t.bossRole}อยู่เบื้องหลัง และคุณไม่ได้ชี้ตัวเขา`]
    :['half','ชี้ถูกคน แต่หลักฐานไม่พอ',`${n(a)}คือ${t.handRole}จริง แต่คุณมีหลักฐานที่ชี้ถึงเขาแค่ ${h} ชิ้น ต้องมีอย่างน้อย 4 ชิ้น และยังมี${t.bossRole}อยู่เบื้องหลังอีกคน`];
  return['bad','ชี้ผิดตัว',`${n(a)}ไม่ใช่คนทำ คนผิดตัวจริงยังลอยนวล`]}
function finish(e){SFX.play(K.good.includes(e.id)?'win':'lose');S.end=e;S.phase='end';S.node=null;ends(e.id);save();render()}
function grade(){const sc=S.trust+S.cond+Math.max(-20,Math.min(40,S.money/150));return sc>=150?'หอในฝันของซอยนี้':sc>=105?'หอที่พออยู่ได้':'หอที่ใกล้ร้าง'}
// ---------- render ----------
function card(l,stamp,dark){if(!l)return'';return `<div class="card ${dark?'dark':''}">${stamp?`<span class="stampmark">${stamp}</span>`:''}<h2>${l.title}</h2>${l.text?`<p>${l.text}</p>`:''}${l.delta?`<p class="delta">${l.delta}</p>`:''}</div>`}
function face(w,size){return `<img src="img/${w}.png" alt="${P[w].name}" width="${size}" height="${size}">`}
function isNight(){if(S.phase==='node'&&S.node){const n=N[S.node](S);if(n.night)return true;if(S.after==='play')return false}
  return ['intro','dusk','sleep','accuse','end'].includes(S.phase)||S.slot===2}
function render(){
  if(menu)return renderMenu();
  const inGame=!['intro','end'].includes(S.phase),ng=isNight();
  $('chip').textContent=S.phase==='intro'?'คืนก่อนวันแรก':S.phase==='end'?'ปิดคดี':`วันที่ ${S.day}/${K.days} · ${S.phase==='node'&&S.after==='play'?'เช้า':['dusk','sleep','accuse'].includes(S.phase)||(S.phase==='node'&&ng)?'ดึก':SLOTS[Math.min(S.slot,2)]}`;
  $('pips').innerHTML=inGame?[0,1,2].map(i=>`<i class="${i<S.slot?'used':''}"></i>`).join(''):'';
  $('stats').innerHTML=`<div class="stat"><span>เงิน</span><b>${S.money.toLocaleString()}</b></div>
   <div class="stat"><span>ความไว้ใจ</span><b>${S.trust}</b><div class="bar ${S.trust<25?'low':''}"><i style="width:${S.trust}%"></i></div></div>
   <div class="stat"><span>สภาพหอ</span><b>${S.cond}</b><div class="bar ${S.cond<40?'low':''}"><i style="width:${S.cond}%"></i></div></div>
   <div class="stat"><span>ถูกจับตา</span><b>${S.heat}</b><div class="bar heat ${S.heat>=50?'hot':''}"><i style="width:${S.heat}%"></i></div></div>`;
  const tabs=(S.phase==='play'||S.phase==='accuse')&&!modal;
  $('nav').style.display=tabs?'':'none';
  document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-current',b.dataset.tab===S.tab));
  if(S.tab==='file'&&tabs)S.seen=S.clues.length;
  $('nbadge').innerHTML=S.clues.length>S.seen?`<span class="badge">${S.clues.length-S.seen}</span>`:'';
  const play=S.phase==='play';let m='';
  if(S.phase==='intro')m=`<div class="card"><span class="stampmark">ลับ</span><h2>${K.intro[0]}</h2>${K.intro.slice(1).map(p=>`<p>${p}</p>`).join('')}</div><div class="btns"><button class="act primary" data-a="start">${K.startLabel}</button>${ORDER.length>1?`<button class="act" data-a="menu" style="justify-content:center">เลือกซีซัน</button>`:''}</div>`;
  else if(S.phase==='node'){const n=N[S.node](S);
    m=(S.after==='play'&&S.last&&S.last.title==='คืนผ่านไป'?`<p class="delta" style="color:var(--dim);margin:0 0 8px">${S.last.delta}</p>`:'')+(S.last&&S.last.chain?card(S.last,'',n.night):'')+
     (n.who?`<div class="talk">${face(n.who,96)}<div class="card ${n.night?'dark':''}" style="flex:1;margin:0"><span class="stampmark">${n.stamp||''}</span><h2>${n.title}</h2><p>${n.text}</p></div></div>`:card({title:n.title,text:n.text},n.stamp,n.night))+
     `<div class="btns">${n.choices.map((c,i)=>{const off=c.off&&c.off(S);return `<button class="act" data-a="pick" data-i="${i}" ${off?'disabled':''}>${c.l}${off||c.s?`<small>${off||c.s}</small>`:''}</button>`}).join('')}</div>`}
  else if(S.phase==='dusk')m=card(S.last)+`<div class="btns"><button class="act primary" data-a="dusk">ปิดไฟออฟฟิศ กลับห้อง</button></div>`;
  else if(S.phase==='sleep')m=card(S.last,'',1)+`<div class="btns"><button class="act primary" data-a="sleep">รอให้เช้า</button></div>`;
  else if(S.phase==='end'){const e=S.end,E=K.ENDS[e.id],found=ends();
    const txt=e.id==='goat'?K.GOAT[e.who]+K.goatTail:E[1],good=K.good.includes(e.id),nxt=ORDER[ORDER.indexOf(K.id)+1];
    const epi=K.epi?K.epi(S,e):'',V=verdict(e);
    m=`<div class="card"><span class="stampmark">ปิดแฟ้ม</span><p class="delta">ตอนจบของคุณ</p><p class="endtitle">${E[0]}</p><div class="verdict ${V[0]}"><b>ผลการชี้ตัว: ${V[1]}</b><span>${V[2]}</span></div><p>${txt}${epi}</p>
     <p class="delta">หอของคุณ: ${grade()} · หลักฐาน ${S.clues.length}/${TOTAL} · ตอนจบที่เจอแล้ว ${found.length}/${Object.keys(K.ENDS).length}</p></div>
     ${good&&K.teaser?`<div class="card dark"><h2>ยังไม่จบ</h2><p>${K.teaser}</p></div>`:good?'':`<p class="empty">${K.hintEnd}</p>`}
     ${good&&nxt?`<div class="btns" style="margin-bottom:8px"><button class="act primary" data-a="season" data-id="${nxt}">เล่น${CASES[nxt].season}: ${CASES[nxt].title}</button></div>`:''}
     <div class="btns"><button class="act" data-a="copy">คัดลอกผลไปแชร์</button><button class="act ${good&&nxt?'':'primary'}" data-a="restart">เล่นอีกรอบ</button></div><div class="toast" id="toast"></div>`}
  else if(modal){const {who,st}=modal;m=`<div class="talk">${face(who,96)}<div class="card" style="flex:1;margin:0"><h2>${P[who].name}</h2><p>${st.say}</p></div></div>
    <h3>คุณจะพูดอย่างไร</h3><div class="btns">${st.g?`<button class="act" data-a="ans" data-k="g">${st.g[0]}<small>${st.g[2]&&st.g[2].clue&&gated(who)&&S.trust<GATE?'ความไว้ใจไม่ถึง '+GATE+' อาจโดนเลี่ยง':'ถามดี'}</small></button>`:''}${st.p?`<button class="act" data-a="ans" data-k="p">${st.p[0]}<small>กดดัน · ถูกจับตา +3</small></button>`:''}<button class="act" data-a="back">ยังไม่คุยตอนนี้</button></div>`}
  else if(S.tab==='dorm'){
    m=card(S.last)+`<h3>ตรวจสถานที่ (ใช้หนึ่งช่วงเวลา)</h3><div class="btns">`+PLACES.map(p=>{const n=S.place[p.id]||0,st=stepOf(p),done=!st,gone=st&&st.gone&&st.gone(S),lock=!anyOf(p.need)||(st&&!anyOf(st.need));
      return `<button class="act" data-a="ins" data-id="${p.id}" ${done||gone||lock||!play?'disabled':''}>${p.name}<small>${done?'ตรวจครบแล้ว':gone?gone:!anyOf(p.need)?p.hint:lock?st.hint:n?'ดูให้ละเอียดขึ้น':''}</small></button>`}).join('')+`</div>
     <h3>ดูแลหอ (ใช้หนึ่งช่วงเวลา)</h3><div class="btns">
     <button class="act" data-a="mg" data-k="fix" ${S.money<800||!play?'disabled':''}>ซ่อมแซมหอ<small>−800 · สภาพหอ +12 · ไว้ใจ +3</small></button>
     <button class="act" data-a="mg" data-k="meal" ${S.money<400||!play?'disabled':''}>ทำกับข้าวเลี้ยงผู้เช่า<small>−400 · ความไว้ใจ +8</small></button>
     <button class="act" data-a="mg" data-k="rent" ${!play?'disabled':''}>ตามเก็บค่าเช่าค้าง<small>+1,500 · ความไว้ใจ −6</small></button>
     <button class="act" data-a="mg" data-k="low" ${!play||S.heat<10?'disabled':''}>ทำตัวเงียบๆ หนึ่งช่วง<small>ถูกจับตา −12</small></button></div>`}
  else if(S.tab==='people'){
    const row=w=>{const p=P[w];if(p.show&&!p.show(S))return'';const st=stage(w),done=!st;let why='';
      if(done)why='เล่าหมดแล้ว';else if(p.avail&&!p.avail(S))why=p.lock(S);else if(st.until&&S.day>st.until)why=st.gone;else if(!anyOf(st.need))why='ยังไม่มีเรื่องจะถามเพิ่ม';else if(st.cond&&!st.cond(S))why=st.lock;else if(S.trust<25&&gated(w))why='ไม่ยอมคุยด้วย';
      const hw=K.hint&&K.hint.who===w?hintWhy():null;
      return `<div class="person">${face(w,72)}<div class="info"><b>${p.name} · ${p.room}</b><span>${p.role}</span><span style="color:var(--lamp)">${why}</span>${hw!==null?`<span>${K.hint.label||'เปิดไพ่'} ${hintCost().toLocaleString()} บาท · วันละครั้ง${hw&&hw!=='-'?' · '+hw:''}</span>`:''}</div><div style="display:grid;gap:6px"><button data-a="talk" data-w="${w}" ${why||!play?'disabled':''}>${p.phone?'โทร':'คุย'}</button>${hw!==null?`<button data-a="hint" ${hw?'disabled':''}>ดูดวง</button>`:''}</div></div>`};
    const ks=Object.keys(P);
    m=(S.trust<25?`<div class="card"><h2>ไม่มีใครอยากคุยด้วย</h2><p>ความไว้ใจต่ำกว่า 25 ผู้เช่าปิดประตูใส่คุณ ถ้าตกถึง 10 ตอนสิ้นวัน ป้าจะให้คุณออก ลองทำกับข้าวเลี้ยงผู้เช่าหรือซ่อมแซมหอ</p></div>`:'')+
      `<h3>ผู้ต้องสงสัย</h3>`+ks.filter(w=>P[w].kind==='s').map(row).join('')+`<h3>พยาน</h3>`+ks.filter(w=>P[w].kind==='w').map(row).join('')}
  else if(S.tab==='file'){
    const can=S.day>=4||S.phase==='accuse';
    const grp=k=>{const a=S.clues.filter(c=>C[c].k===k);return a.length?`<h3>${KN[k]} (${a.length})</h3>`+a.map(c=>`<div class="clue ${C[c].boss?'boss':C[c].hand?'hand':''} ${fresh_clues.includes(c)?'new':''}"><b>${C[c].t}</b>${C[c].d}</div>`).join(''):''};
    m=(S.phase==='accuse'?card(S.last,'คืนสุดท้าย',1):'')+`<div class="tagrow"><span>หลักฐาน ${S.clues.length}/${TOTAL}</span><span><i style="background:var(--lamp)"></i>${K.tags.hand} ${K.cnt(S,'hand')}</span><span><i style="background:var(--stamp)"></i>${K.tags.boss} ${K.cnt(S,'boss')}</span></div>`+
     (S.clues.length?grp('obj')+grp('doc')+grp('say'):`<p class="empty">${K.emptyFile}</p>`)+
     `<h3>ชี้ตัว</h3>`+(can?`<p class="empty">${K.accuseHint}</p><div class="btns">${K.suspects.filter(w=>!P[w].show||P[w].show(S)).map(w=>`<button class="act danger" data-a="acc" data-w="${w}">${P[w].name} · ${P[w].room}</button>`).join('')}</div>`:`<p class="empty">ชี้ตัวได้ตั้งแต่วันที่ 4 เป็นต้นไป</p>`);
    fresh_clues=[]}
  $('main').innerHTML=m;paint();SFX.ambient({night:ng,heat:S.heat,open:(K.open||['ext','park','shop']).includes(S.scene),on:inGame,tense:S.phase==='node'&&ng});
}
document.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;SFX.unlock();
  if(d.a==='mute'){b.textContent=SFX.toggle()?'เสียง: ปิด':'เสียง: เปิด';return}
  SFX.play('click');
  if(d.tab){S.tab=d.tab;modal=null;if(d.tab==='dorm'&&S.phase==='play')S.scene=S.scene||'ext';render();return}
  switch(d.a){
   case'start':S.phase='play';S.last={title:K.first[0],text:K.first[1],delta:''};save();render();break;
   case'menu':menu=true;render();break;
   case'season':menu=false;load(d.id);modal=null;S=fresh();restore();render();break;
   case'pick':pick(+d.i);break;
   case'dusk':enter(K.night[S.day],'sleep');save();render();break;
   case'sleep':nextDay();break;
   case'talk':talk(d.w);break;case'ans':answer(d.k);break;case'back':modal=null;render();break;
   case'ins':inspect(d.id);break;case'hint':hint();break;case'mg':manage(d.k);break;case'acc':accuse(d.w);break;
   case'restart':S=fresh();modal=null;save();render();break;
   case'copy':{const t=`${K.title} ${K.season}: ฉันได้ตอนจบ “${K.ENDS[S.end.id][0]}” หอของฉันคือ${grade()} เก็บหลักฐานได้ ${S.clues.length}/${TOTAL}`;
     (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>$('toast').textContent='คัดลอกแล้ว',()=>$('toast').textContent=t);break}
  }
  window.scrollTo({top:0,behavior:'smooth'});
});
const g=$('cv').getContext('2d');let tick=0;
function paint(){window.drawScene(g,menu||S.phase==='intro'||S.phase==='end'?(K.home||'ext'):S.scene,tick,isNight(),S.slot)}
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)setInterval(()=>{tick++;paint()},110);
// เซฟเก่าอาจไม่มีตัวละครหรือหลักฐานใหม่: เติมค่าเริ่มต้นและตัดหลักฐานที่ไม่รู้จักทิ้ง
function revive(s){const f=fresh(),o=Object.assign(f,s);o.talk={...f.talk,...(s.talk||{})};o.flags={...(s.flags||{})};o.place={...(s.place||{})};
  o.clues=(s.clues||[]).filter(c=>C[c]);if(o.node&&!N[o.node]){o.node=null;o.phase='play'}return o}
function restore(){try{const s=JSON.parse(localStorage.getItem(SAVE)||'null');if(s&&s.v===2)S=revive(s)}catch(e){}}
function renderMenu(){$('chip').textContent='เลือกซีซัน';$('pips').innerHTML='';$('stats').innerHTML='';$('nav').style.display='none';
  $('main').innerHTML=ORDER.map((id,i)=>{const c=CASES[id],f=endsOf(c.save),prev=i&&CASES[ORDER[i-1]],pg=prev&&endsOf(prev.save).some(x=>prev.good.includes(x));
    return `<div class="card"><span class="stampmark">${c.season}</span><h2>${c.title}</h2><p>${c.blurb}</p><p class="delta">ตอนจบที่เจอแล้ว ${f.length}/${Object.keys(c.ENDS).length}${prev&&!pg?' · แนะนำให้ปิดคดี'+prev.season+' ก่อน เรื่องต่อกัน':''}</p></div>
    <div class="btns" style="margin-bottom:14px"><button class="act ${id===K.id?'primary':''}" data-a="season" data-id="${id}" style="justify-content:center">${id===K.id?'เล่นต่อ':'เปิดแฟ้มนี้'}</button></div>`}).join('');paint()}
function start(d){try{if(d&&d.v===2&&d._case){load(d._case);S=revive(d);delete S._case}else restore()}catch(e){}render()}
window.__game={get S(){return S},hintTarget:()=>K.hint?hintTarget():null};
$('mute').textContent=SFX.muted?'เสียง: ปิด':'เสียง: เปิด';
window.claude?.hot?.snapshot?.(()=>({...S,_case:K.id}));
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
})();
