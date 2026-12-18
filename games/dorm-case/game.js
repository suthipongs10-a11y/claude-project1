// เอนจินเกม: อ่านเนื้อหาจาก window.CASES[id] (ไฟล์คดี caseN.js) ซีซันใหม่ = ไฟล์คดีใหม่ ดู SEASONS.md
(function(){
const CASES=window.CASES,ORDER=Object.keys(CASES),SLOTS=['เช้า','บ่าย','ค่ำ'];
let K,P,C,T,PLACES,N,SAVE,TOTAL,menu=false,book=false;
function load(id){K=CASES[id]||CASES[ORDER[0]];({P,C,T,PLACES,N}=K);SAVE=K.save;TOTAL=Object.keys(C).length;window.CASE=K;
  document.querySelector('h1').textContent=K.title;try{localStorage.setItem('dormcase_cur',K.id)}catch(e){}}
const LS={get(k,d){try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
function endsOf(key){const a=LS.get(key+'_ends',[]);return Array.isArray(a)?a:[]}
let cur=ORDER[0];try{cur=localStorage.getItem('dormcase_cur')||cur}catch(e){}
load(cur);
const KN={obj:'วัตถุพยาน',doc:'เอกสาร',say:'คำให้การ'};
const fresh=()=>({v:2,day:1,slot:0,...K.start,...(K.carry?K.carry(endsOf):{}),clues:[],talk:Object.fromEntries(Object.keys(P).map(k=>[k,0])),place:{},flags:{},tab:'dorm',phase:'intro',last:null,end:null,node:null,after:null,scene:K.home||'ext',seen:0,
  // ร่างสรุปคดี ผลที่ยื่น วันที่ทบทวนล่าสุด คำโกหกที่หักล้างแล้ว อำนาจเจ้าของหอที่ใช้ การกดดันและการซื้อไพ่ บันทึกรายวัน
  concl:{doer:null,method:'?',motive:'?',boss:null},sub:null,rev:0,broke:[],pw:{snoop:0,caught:0,threat:{},cam:0},used:{pr:0,hint:0,memo:0},dlog:[]});
let S=fresh(),modal=null,sheet=null,fresh_clues=[],bookFrom=null;
const $=id=>document.getElementById(id),clamp=v=>Math.max(0,Math.min(100,v));
const has=c=>S.clues.includes(c),anyOf=a=>!a||a.some(has);
function save(){LS.set(SAVE,S)}
function ends(add){const a=endsOf(SAVE);if(add&&!a.includes(add)){a.push(add);LS.set(SAVE+'_ends',a)}return a}
function apply(e){e=e||{};let out=[];const sg=n=>(n>0?'+':'')+n;
  if(e.money){S.money+=e.money;out.push('เงิน '+sg(e.money))}
  if(e.trust){S.trust=clamp(S.trust+e.trust);out.push('ความไว้ใจ '+sg(e.trust))}
  if(e.cond){S.cond=clamp(S.cond+e.cond);out.push('สภาพหอ '+sg(e.cond))}
  if(e.heat){S.heat=clamp(S.heat+e.heat);out.push('ถูกจับตา '+sg(e.heat));if(e.heat>=8){shake();SFX.play('sting')}}
  if(e.money<0)SFX.play('coin');if(e.trust<=-4)SFX.play('bad');
  [].concat(e.clue||[]).forEach(c=>{if(C[c]&&!has(c)){S.clues.push(c);fresh_clues.push(c);SFX.play('clue');out.push('ได้'+KN[C[c].k]+': '+C[c].t);if(C[c].boss){S.heat=clamp(S.heat+6);out.push('ถูกจับตา +6')}}});
  if(e.flag){const [k,v]=e.flag.split(':');S.flags[k]=v||1}
  if(e.lose){const n=S.heat>=50?2:S.heat>=20?1:0,lost=S.clues.filter(c=>C[c].carry).slice(0,n);
    if(lost.length){S.clues=S.clues.filter(c=>!lost.includes(c));S.flags.lostNames=lost.map(c=>'“'+C[c].t+'”').join(' และ ')}}
  return out.join(' · ')}
function shake(){const el=$('scene');el.classList.remove('shake');void el.offsetWidth;el.classList.add('shake')}
function stage(w){const a=T[w];if(S.talk[w]==null)S.talk[w]=0;let i=S.talk[w];while(a[i]&&a[i].lock===''&&a[i].cond&&!a[i].cond(S))i=++S.talk[w];return a[i]}
function enter(id,after){S.node=id;S.after=after;S.phase='node';const n=N[id](S);if(n.bg)S.scene=n.bg;if(n.sfx)SFX.play(n.sfx)}
function spend(title,text,delta){S.last={title,text,delta};S.slot++;modal=null;sheet=null;
  if(S.slot>=3){if(S.day<K.days)S.phase='dusk';else{S.phase='accuse';S.tab='file';S.last={title:'หมดเวลา',text:K.deadline,delta:''}}}
  save();render()}
function nextDay(){const rent=300+(S.trust>=60?300:S.trust>=40?150:0);let inc=rent-300,notes=['ค่าเช่าเข้า +'+rent,'ค่าน้ำค่าไฟ −300'];
  S.cond=clamp(S.cond-4);notes.push('ตึกเก่าทรุดลง สภาพหอ −4');
  if(S.cond<40){inc-=400;S.trust=clamp(S.trust-3);notes.push('หอทรุดโทรม ค่าซ่อมจุกจิก −400 ความไว้ใจ −3')}
  if(S.day>=3){S.trust=clamp(S.trust-2);notes.push('คดียังไม่คลี่ ผู้เช่ากังวล ความไว้ใจ −2')}
  S.money+=inc;if(S.money<0){S.trust=clamp(S.trust-5);notes.push('เงินติดลบ ค้างค่าไฟ ความไว้ใจ −5')}
  logDay();
  if(S.trust<=10)return finish({id:'empty'});
  // กล้องหน้าหอ: ทุกคืนหลังติดตั้ง เอนจินเปิดภาพของคืนนั้นจาก K.cam
  let cam=null;if(S.pw.cam&&K.cam){const x=K.cam.find(c=>c.day===S.day);if(x){const d=x.clue?apply({clue:x.clue}):'';cam={text:x.text,delta:d}}}
  S.day++;S.slot=0;S.scene=K.home||'ext';S.last={title:'คืนผ่านไป',text:'',delta:notes.join(' · '),cam};
  const m=K.morning[S.day];if(m)enter(m,'play');else S.phase='play';save();render()}
function logDay(){S.dlog=(S.dlog||[]).filter(x=>x.d!==S.day);S.dlog.push({d:S.day,t:S.trust,h:S.heat,n:S.clues.length})}
function pick(i){const n=N[S.node](S),c=n.choices[i];let r=typeof c.r==='function'?c.r(S):c.r;let fx=r[1]||{};
  // กล้องหน้าหอลดค่าถูกจับตาจากเหตุการณ์กลางดึกลง 2
  if(S.pw.cam&&n.night&&S.after==='sleep'&&fx.heat>0)fx={...fx,heat:Math.max(0,fx.heat-2)};
  const d=apply(fx),nx=r[2];
  S.last={title:n.title,text:r[0],delta:d};
  if(nx&&nx.end)return finish({id:nx.end});
  // ต่อฉากเหตุการณ์: next เป็น {node:id} หรือฉากมี then(S) ที่คืน id ของฉากถัดไป
  const nn=nx!=='back'&&S.after!=='accuse'&&((nx&&nx.node)||(n.then&&n.then(S)));
  if(nn&&N[nn]){S.last.chain=1;enter(nn,S.after);save();render();return}
  if(nx==='back'||S.after==='accuse'){S.acc=null;S.phase='accuse';S.tab='file'}
  else if(S.after==='sleep')S.phase='sleep';else{S.phase='play';S.scene=K.home||'ext'}
  S.node=null;save();render()}
function talk(w){const st=stage(w);S.scene=P[w].scene;modal={who:w,st,i:S.talk[w]};render()}
const GATE=45,gated=w=>P[w].kind==='s'&&!P[w].outsider;
// ขั้นถัดไปหลังเลือก: 'stay' อยู่ขั้นเดิม ตัวเลข = กระโดดไปขั้นนั้น ไม่ระบุ = ขั้นถัดไป
function adv(w,next){if(next==='stay')return;if(typeof next==='number')S.talk[w]=next;else S.talk[w]++}
const dodge=w=>P[w].name+'ยิ้มสุภาพแล้วเปลี่ยนเรื่อง คุณยังเป็นคนแปลกหน้าของที่นี่ ถามดีๆ จะได้ผลเมื่อความไว้ใจถึง '+GATE;
// ผู้เช่าที่ถูกขู่ไม่ยอมคุยดีๆ อีก ถ้าขั้นนั้นไม่มีทางกดดัน เอนจินสร้าง "พูดห้วนๆ" จากคำถามดี
const harsh=st=>st.p||(st.g&&['พูดห้วนๆ: '+st.g[0],st.g[1],(({trust,...o})=>({...o,trust:(trust<0?trust:0)-2}))(st.g[2]||{})]);
function answer(k){const {who,st}=modal;let c=k==='h'?harsh(st):k==='m'?[st.memo.label,...st.memo.r]:st[k],fx={...c[2]},text=c[1];
  if(k==='p'||k==='h'){fx.heat=(fx.heat||0)+3;S.used.pr++}
  if(k==='g'||k==='m'){if(fx.trust>0)fx.trust=Math.ceil(fx.trust/2);
    if(fx.clue&&gated(who)&&S.trust<GATE){fx={stay:1};text=dodge(who)}}
  if(k==='m'&&!fx.stay)S.used.memo++;
  const d=apply(fx);if(!fx.stay)adv(who,k==='m'?c[3]:undefined);
  SFX.play(P[who].phone?'ring':'talk');spend((P[who].phone?'โทรหา':'คุยกับ')+P[who].name,text,d)}
// ---------- จับโกหก: ขั้นที่มี lie:{id?,clue,t,stmt?,ok:[text,fx,next],bad:[text,fx]} ----------
const lieId=(w,i,L)=>L.id||w+'.'+i;
function lieOpen(){const {who,st,i}=modal;return st&&st.lie&&!S.broke.includes(lieId(who,i,st.lie))}
function present(c){const {who,st,i}=modal,L=st.lie,ok=[].concat(L.clue).includes(c);let text,d;
  if(ok){d=apply(L.ok[1]);S.broke.push(lieId(who,i,L));adv(who,L.ok[2]);text=L.ok[0];SFX.play('sting')}
  else{d=apply({...(L.bad[1]||{}),stay:1});text=L.bad[0];SFX.play('talk')}
  spend('ยื่นหลักฐานแย้ง'+P[who].name,'คุณยื่น “'+C[c].t+'” ให้ดู '+text,d)}
function allLies(){const out=[];Object.keys(T).forEach(w=>T[w].forEach((st,i)=>st.lie&&out.push({w,i,id:lieId(w,i,st.lie),L:st.lie})));return out}
// ---------- ความจำข้ามรอบ: <save>_mem = {clues,best,runs} ----------
function mem(){const m=LS.get(SAVE+'_mem',null);return m&&Array.isArray(m.clues)?m:{clues:[],best:0,runs:0}}
function memSave(){const m=mem(),set=new Set(m.clues.filter(c=>C[c]));S.clues.forEach(c=>set.add(c));
  LS.set(SAVE+'_mem',{clues:[...set],best:Math.max(m.best||0,S.sub?S.sub.n:0),runs:(m.runs||0)+1})}
function memoOn(st){const M=st&&st.memo;return !!(M&&!has(M.clue)&&mem().clues.includes(M.clue)&&(!M.until||S.day<=M.until))}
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
function hint(){if(hintWhy())return;const t=hintTarget(),cost=hintCost();S.flags.hintDay=S.day;S.flags.hintTo=t.id;S.used.hint++;
  SFX.play('paper');S.scene=P[K.hint.who].scene;S.tab='dorm';spend(K.hint.title||('ให้'+P[K.hint.who].name+'เปิดไพ่'),K.hint.read(S,t),apply({money:-cost}))}
function manage(k){S.scene=K.home||'ext';
  if(k==='fix')spend('ซ่อมแซมหอ','คุณเปลี่ยนหลอดไฟทางเดิน อุดรอยรั่วบนดาดฟ้า และทาสีราวบันไดใหม่',apply({money:-800,cond:12,trust:3}));
  else if(k==='meal')spend('ทำกับข้าวเลี้ยงผู้เช่า','คุณยืมครัวป้าศรีทำแกงหม้อใหญ่ ตั้งโต๊ะที่ลานหอ คนที่ไม่เคยคุยกันได้นั่งกินข้าวด้วยกัน และมีคนเริ่มเรียกชื่อคุณ',apply({money:-400,trust:8}));
  else if(k==='rent')spend('ตามเก็บค่าเช่าค้าง','คุณเคาะประตูทีละห้อง ได้เงินมาบ้าง แต่ไม่มีใครยิ้มให้',apply({money:1500,trust:-6}));
  else spend('ทำตัวเงียบๆ หนึ่งช่วง',K.lowText,apply({heat:-12,trust:2}))}
// ---------- อำนาจเจ้าของหอ: กุญแจสำรอง ขู่ไม่ต่อสัญญา กล้องหน้าหอ ----------
const CAMCOST=1500;
function snoopWho(){return Object.keys(K.snoop||{}).filter(w=>P[w]&&(!P[w].show||P[w].show(S)))}
function snoopNext(w){return (K.snoop[w]||[]).map(x=>typeof x==='string'?{c:x}:x).find(x=>C[x.c]&&!has(x.c)&&anyOf(x.need))}
function snoopRisk(){return S.slot===2?'ช่วงค่ำทุกคนอยู่ห้อง':S.heat>=30?'มีคนจับตาคุณอยู่ (ถูกจับตา '+S.heat+')':''}
function snoop(w){const x=snoopNext(w);if(!x||S.phase!=='play')return;const p=P[w],why=snoopRisk();S.scene=p.scene||'corr';
  if(why){S.pw.caught++;SFX.play('bad');
    spend('ค้น'+p.room,`คุณไขกุญแจสำรองเข้า${p.room} ยังไม่ทันเปิดลิ้นชัก ${p.name}ก็ยืนอยู่ที่ประตู ${why} ไม่มีใครต้องพูดอะไร ข่าวไปถึงทุกห้องก่อนมืด`,apply({trust:-12,heat:6}))}
  else{S.pw.snoop++;SFX.play('search');
    spend('ค้น'+p.room,`คุณไขกุญแจสำรองเข้า${p.room}ตอน${p.name}ไม่อยู่ ค้นอยู่สิบนาที แล้ววางทุกอย่างคืนที่เดิม ไม่มีใครเห็น ยกเว้นคุณเอง`,apply({trust:-3,clue:x.c}))}}
function threatWhy(w){const p=P[w];if(!gated(w)||(p.show&&!p.show(S)))return null;const st=stage(w);if(!st)return 'เล่าหมดแล้ว';
  if(p.avail&&!p.avail(S))return p.lock(S);if(st.until&&S.day>st.until)return st.gone;if(!anyOf(st.need))return 'ยังไม่มีเรื่องให้บังคับ';
  if(st.cond&&!st.cond({...S,trust:100}))return st.lock||'ยังไม่ถึงเวลา';const c=st.g&&st.g[2]&&st.g[2].clue;
  if(!c||[].concat(c).every(has))return 'ขู่ไปก็ไม่ได้อะไรเพิ่ม';return ''}
function threaten(w){if(threatWhy(w)!==''||S.phase!=='play')return;const st=stage(w),p=P[w],g=st.g,same=st.p&&st.p[2]&&String(st.p[2].clue)===String(g[2].clue);
  const fx={...g[2]};if(fx.trust>0)delete fx.trust;fx.trust=(fx.trust||0)-10;delete fx.stay;
  S.talk[w]++;S.pw.threat[w]=1;S.scene=p.scene||'corr';SFX.play('knock');
  spend('ขู่'+p.name,`คุณยืนขวางประตู${p.room} บอก${p.name}ว่าเดือนหน้าจะไม่ต่อสัญญาถ้ายังไม่พูด ประตูห้องอื่นแง้มฟัง `+(same?st.p[1]:g[1]),apply(fx))}
function camWhy(){if(!K.cam)return null;if(S.pw.cam)return 'ติดแล้วตั้งแต่วันที่ '+S.pw.cam;if(S.phase!=='play')return '-';if(S.money<CAMCOST)return 'เงินไม่พอ';return ''}
function cam(){if(camWhy())return;S.pw.cam=S.day;SFX.play('coin');
  spend('ติดกล้องวงจรปิดหน้าหอ','ช่างเดินสายกล้องตัวเล็กไว้เหนือประตูหน้าหอ เลนส์หันไปทางบันไดกับปากซอย ผู้เช่าที่เดินผ่านเงยหน้ามองมันแล้วรีบเดินต่อ',apply({money:-CAMCOST,trust:-5}))}
function ruleLine(){const r=K.ruled||{},sn=(S.pw.snoop||0)+(S.pw.caught||0),th=Object.keys(S.pw.threat||{}).length;
  return sn&&th?(r.both||''):sn?(r.snoop||''):th?(r.threat||''):''}
// ---------- สรุปคดี: K.concl={method:[{id,t,from}],motive:[...],truth:{doer,method,motive,boss},alt?:[...]} ----------
const CO=()=>K.concl||null,SK=['doer','method','motive','boss'],LBL={doer:'คนลงมือ',method:'วิธี',motive:'แรงจูงใจ',boss:'คนเบื้องหลัง'};
const sus=()=>K.suspects.filter(w=>!P[w].show||P[w].show(S));
function optsOf(k){if(k==='doer')return sus().map(w=>({v:w,t:P[w].name}));if(k==='boss')return [...sus().map(w=>({v:w,t:P[w].name})),{v:'none',t:'ไม่มีใคร'}];
  return [{v:'?',t:'ยังไม่รู้'},...(CO()[k]||[]).filter(o=>anyOf(o.from)).map(o=>({v:o.id,t:o.t}))]}
function slotText(k,v){if(v==null)return '';if(k==='doer'||k==='boss')return v==='none'?'ไม่มีใคร':P[v]?P[v].name:'';if(v==='?')return 'ยังไม่รู้';const o=(CO()[k]||[]).find(o=>o.id===v);return o?o.t:'ยังไม่รู้'}
// ประโยคทางเลือก (alt) ใช้ตัดสินเมื่อช่องคนลงมือตรงกับของมันเท่านั้น ไม่งั้นเทียบกับประโยคหลัก
function score(c){let best=null;const ts=[CO().truth,...(CO().alt||[])],own=ts.filter(t=>t.doer===c.doer);(own.length?own:[ts[0]]).forEach(t=>{const m=SK.map(k=>c[k]!=null&&c[k]===t[k]),n=m.filter(Boolean).length;if(!best||n>best.n)best={n,m,t}});return best}
const canAccuse=()=>S.day>=4||S.phase==='accuse';
function submitWhy(){if(!canAccuse())return 'ยื่นได้ตั้งแต่วันที่ 4';if(!['play','accuse'].includes(S.phase))return '-';if(!S.concl.doer)return 'ยังไม่ได้เลือกคนลงมือ';if(!S.concl.boss)return 'ยังไม่ได้เลือกคนเบื้องหลัง';return ''}
function submit(){if(submitWhy())return;const c={...S.concl},sc=score(c),eff=c.boss!=='none'?c.boss:c.doer;
  S.sub={...c,n:sc.n,m:sc.m,day:S.day};const wrong=sc.m.filter(x=>!x).length;
  if(eff===CO().truth.boss&&wrong){S.trust=clamp(S.trust-8*wrong);SFX.play('bad');
    S.last={title:'เรื่องเล่าที่มีรู',text:'คนที่ฟังสรุปของคุณซุบซิบกัน บางช่องไม่ตรงกับที่พวกเขารู้ เขาเริ่มไม่แน่ใจว่าจะยืนข้างคุณ',delta:'ช่องที่ผิด '+wrong+' ช่อง · ความไว้ใจ −'+8*wrong,chain:1}}
  else S.last=null;
  accuse(eff)}
function reviewWhy(){if(S.phase!=='play')return '-';if(S.day<4)return 'ทบทวนได้ตั้งแต่วันที่ 4';if(S.rev===S.day)return 'วันนี้ทบทวนไปแล้ว พรุ่งนี้ค่อยโทรใหม่';return ''}
function review(){if(reviewWhy())return;S.rev=S.day;const n=score(S.concl).n;SFX.play('ring');
  spend('ทบทวนกับป้า',(K.concl.review||'คุณโทรหาป้า อ่านร่างสรุปให้ฟังทีละช่อง ป้าเงียบไปนาน แล้วพูดแค่ว่า')+` “ถูก ${n} จาก 4 ช่อง ที่เหลือหนูไปหาเอาเอง”`,'')}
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
// ช่องสรุปพร้อมเครื่องหมายถูกผิด ตอนจบที่ไม่ดีไม่บอกคำตอบของช่องที่ผิด
function slotRows(e){const s=S.sub;if(!s||!CO())return '';const good=K.good.includes(e.id),sc=score(s);
  return `<div class="slots">`+SK.map((k,i)=>`<div class="sl ${sc.m[i]?'ok':'no'}"><i>${sc.m[i]?'ถูก':'ผิด'}</i><span><b>${LBL[k]}</b> ${slotText(k,s[k])}${!sc.m[i]&&good?`<em>ที่จริง: ${slotText(k,sc.t[k])}</em>`:''}</span></div>`).join('')+`<p class="delta">สรุปถูก ${sc.n} จาก 4 ช่อง${good||sc.n===4?'':' · ช่องที่ผิดต้องหาเอาเองในรอบหน้า'}</p></div>`}
function finish(e){SFX.play(K.good.includes(e.id)?'win':'lose');S.end=e;S.phase='end';S.node=null;ends(e.id);
  if(e.id==='goat'&&e.who){const g=LS.get(SAVE+'_goats',[]);if(!g.includes(e.who)){g.push(e.who);LS.set(SAVE+'_goats',g)}}
  logDay();memSave();achCheck(e);save();render()}
function grade(){const sc=S.trust+S.cond+Math.max(-20,Math.min(40,S.money/150));return sc>=150?'หอในฝันของซอยนี้':sc>=105?'หอที่พออยู่ได้':'หอที่ใกล้ร้าง'}
// ---------- ความสำเร็จ: เก็บใน dormcase_ach = {id: caseId} ----------
const ACH=[
 {id:'clean',t:'สรุปไม่มีรู',d:'ปิดคดีได้ดีด้วยสรุปที่ถูกครบสี่ช่อง',f:x=>x.good&&x.n===4},
 {id:'soft',t:'ไม่ต้องขึ้นเสียง',d:'ปิดคดีได้ดีโดยไม่กดดันใครเลย',f:x=>x.good&&!S.used.pr},
 {id:'keys',t:'กุญแจอยู่ในพวง',d:'ปิดคดีได้ดีโดยไม่ค้นห้องและไม่ขู่ผู้เช่า',f:x=>x.good&&!S.pw.snoop&&!S.pw.caught&&!Object.keys(S.pw.threat).length},
 {id:'early',t:'ไม่รอวันสุดท้าย',d:'ยื่นสรุปและปิดคดีได้ดีก่อนวันที่ 7',f:x=>x.good&&S.sub&&S.sub.day<7},
 {id:'cards',t:'ไม่ง้อไพ่',d:'ปิดคดีได้ดีโดยไม่ซื้อคำทำนาย',f:x=>x.good&&!S.used.hint},
 {id:'liar',t:'ไม่มีคำโกหกรอด',d:'หักล้างคำโกหกได้ครบทุกข้อของซีซันในรอบเดียว',f:x=>x.lies.length&&x.lies.every(l=>S.broke.includes(l.id))},
 {id:'loved',t:'หอในใจคน',d:'จบเรื่องด้วยความไว้ใจ 80 ขึ้นไป',f:x=>S.trust>=80&&x.e.id!=='empty'},
 {id:'full',t:'แฟ้มเต็ม',d:'เคยถือหลักฐานครบทุกชิ้นของซีซัน (นับรวมทุกรอบ)',f:x=>Object.keys(C).every(c=>x.mem.includes(c))},
 {id:'goats',t:'แพะครบคอก',d:'เคยเห็นตอนจบชี้ผิดตัวของทุกคน',f:x=>Object.keys(K.GOAT).every(w=>x.goats.includes(w))},
 {id:'both',t:'สองแฟ้มปิดสนิท',d:'ปิดคดีได้ดีครบทุกซีซัน',f:()=>ORDER.every(id=>endsOf(CASES[id].save).some(x=>CASES[id].good.includes(x)))}];
const achAll=()=>LS.get('dormcase_ach',{});
function achCheck(e){const got=achAll(),x={e,good:K.good.includes(e.id),n:S.sub?S.sub.n:0,lies:allLies(),mem:mem().clues,goats:LS.get(SAVE+'_goats',[])},neu=[];
  [...ACH.map(a=>({...a,key:a.id})),...(K.ach||[]).map(a=>({...a,key:K.id+'_'+a.id,f:y=>a.test(S,e,y.good)}))].forEach(a=>{if(!got[a.key]&&a.f(x)){got[a.key]=K.id;neu.push(a)}});
  if(neu.length){LS.set('dormcase_ach',got);neu.forEach(a=>toast('ได้ความสำเร็จ: '+a.t))}}
let toasts=[],toastOn=false;
function toast(t){toasts.push(t);if(!toastOn)nextToast()}
function nextToast(){const el=$('achtoast');if(!el)return;const t=toasts.shift();if(!t){el.className='achtoast';toastOn=false;return}
  toastOn=true;el.textContent=t;el.className='achtoast on';setTimeout(()=>{el.className='achtoast';setTimeout(nextToast,350)},2600)}
// ---------- ภาพสรุปไปแชร์ 1080x1350 ไม่มีชื่อคนร้าย ----------
function dayColor(i){const L=S.dlog||[],x=L[i];if(!x)return '#2b4553';const prev=i?L[i-1]:{t:(L[0]&&L[0].t)||S.trust,n:0};
  return x.t-prev.t<=-5?'#cf4a32':x.n-prev.n>=2?'#6fb59a':'#f2a541'}
async function shareCard(){try{await document.fonts.ready}catch(e){}
  const cv=document.createElement('canvas');cv.width=1080;cv.height=1350;const g=cv.getContext('2d'),drawn=[];
  const E=K.ENDS[S.end.id],V=verdict(S.end),sc=S.sub&&CO()?score(S.sub).n:null;
  const font=(px,disp)=>`${px}px ${disp?'Chonburi,':''}"IBM Plex Sans Thai Looped","Noto Sans Thai",sans-serif`;
  const seg=window.Intl&&Intl.Segmenter?new Intl.Segmenter('th',{granularity:'word'}):null;
  const words=s=>seg?[...seg.segment(s)].map(x=>x.segment):s.split(/(\s+)/);
  const text=(s,x,y,px,col,opt={})=>{g.font=font(px,opt.disp);g.fillStyle=col;g.textAlign=opt.align||'left';g.textBaseline='alphabetic';
    const max=opt.max||900,lines=[];let line='';words(s).forEach(w=>{if(g.measureText(line+w).width>max&&line.trim()){lines.push(line.trim());line=w.trimStart()}else line+=w});if(line.trim())lines.push(line.trim());
    lines.forEach((l,i)=>{g.fillText(l,x,y+i*px*1.35);drawn.push(l)});return y+lines.length*px*1.35};
  g.fillStyle='#0e1a22';g.fillRect(0,0,1080,1350);
  g.strokeStyle='#f2a541';g.lineWidth=6;g.strokeRect(40,40,1000,1270);
  g.fillStyle='#172a35';g.fillRect(70,70,940,8);
  let y=text(document.title,540,190,72,'#f2a541',{disp:1,align:'center'});
  y=text(K.season+' · '+K.title,540,y+10,40,'#8fa5b0',{align:'center'});
  g.fillStyle='#efe4cc';g.fillRect(90,y+30,900,440);
  g.save();g.translate(860,y+90);g.rotate(.14);g.strokeStyle='#cf4a32';g.lineWidth=5;g.strokeRect(-90,-38,180,64);g.restore();
  text('ปิดแฟ้ม',860,y+110,34,'#cf4a32',{disp:1,align:'center'});
  let yy=text('ตอนจบของคุณ',130,y+110,34,'#5d5340');
  yy=text(E[0],130,yy+40,64,'#cf4a32',{disp:1,max:820});
  yy=text('ผลการชี้ตัว: '+V[1],130,yy+20,44,'#22303a',{max:820});
  const rows=[sc!=null?'สรุปคดีถูก '+sc+' จาก 4 ช่อง':'ยังไม่ได้ยื่นสรุปคดี','หลักฐาน '+S.clues.length+' จาก '+TOTAL,'หอของคุณ: '+grade()];
  y=y+530;rows.forEach(r=>{y=text(r,130,y,42,'#efe4cc')+6});
  text('เจ็ดวันของคุณ',130,y+30,30,'#8fa5b0');
  for(let i=0;i<K.days;i++){g.fillStyle=dayColor(i);g.fillRect(130+i*118,y+52,96,96);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(130+i*118,y+132,96,16)}
  text('คุณจะปิดคดีนี้ได้ดีกว่านี้ไหม',540,1272,32,'#8fa5b0',{align:'center'});
  return {cv,drawn}}
async function share(){const {cv}=await shareCard(),t=$('toast');
  cv.toBlob(async b=>{const f=new File([b],'dormcase-'+K.id+'.png',{type:'image/png'});
    try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:document.title});return}}catch(e){if(e&&e.name==='AbortError')return}
    const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=f.name;document.body.appendChild(a);a.click();a.remove();if(t)t.textContent='บันทึกภาพแล้ว'},'image/png')}
// ---------- render ----------
function card(l,stamp,dark){if(!l)return'';return `<div class="card ${dark?'dark':''}">${stamp?`<span class="stampmark">${stamp}</span>`:''}<h2>${l.title}</h2>${l.text?`<p>${l.text}</p>`:''}${l.delta?`<p class="delta">${l.delta}</p>`:''}</div>`+camCard(l)}
function camCard(l){return l&&l.cam?`<div class="card dark cam"><h2>กล้องหน้าหอ เมื่อคืน</h2><p>${l.cam.text}</p>${l.cam.delta?`<p class="delta">${l.cam.delta}</p>`:''}</div>`:''}
function face(w,size){return `<img src="img/${w}.png" alt="${P[w].name}" width="${size}" height="${size}">`}
function isNight(){if(S.phase==='node'&&S.node){const n=N[S.node](S);if(n.night)return true;if(S.after==='play')return false}
  return ['intro','dusk','sleep','accuse','end'].includes(S.phase)||S.slot===2}
function concl(){const c=S.concl,sl=k=>{const t=slotText(k,c[k]);return `<button class="slotb ${t?'':'blank'}" data-a="slot" data-k="${k}">${t||LBL[k]}</button>`};
  const sw=submitWhy(),rw=reviewWhy();
  return `<h3>สรุปคดี</h3><div class="card concl"><p class="sent">${sl('doer')} ทำ ${sl('method')} เพราะ ${sl('motive')} คนอยู่เบื้องหลังคือ ${sl('boss')}</p>
   <p class="delta">คำในช่องวิธีและแรงจูงใจมาจากหลักฐานที่คุณมี ยิ่งเก็บมาก ยิ่งมีคำให้เลือก</p></div>
   <p class="empty">${K.accuseHint} ถ้าคนที่คุณชี้ถูก แต่ช่องอื่นผิด ช่องที่ผิดแต่ละช่องทำให้ความไว้ใจ −8 ก่อนเผชิญหน้า เพราะไม่มีใครยืนข้างเรื่องเล่าที่มีรู</p>
   <div class="btns">${S.phase==='accuse'?'':`<button class="act" data-a="review" ${rw?'disabled':''}>ทบทวนกับป้า<small>${rw&&rw!=='-'?rw:'ใช้หนึ่งช่วง · บอกแค่ว่าถูกกี่ช่อง'}</small></button>`}
   <button class="act danger" data-a="submit" ${sw?'disabled':''}>ยื่นสรุปคดี${sw&&sw!=='-'?`<small style="color:#fff">${sw}</small>`:''}</button></div>`}
function renderSheet(){const el=$('sheet');if(!sheet){el.innerHTML='';el.className='';return}let h='',body='';
  if(sheet.kind==='slot'){const k=sheet.k,o=optsOf(k),hid=k==='method'||k==='motive'?(CO()[k]||[]).filter(x=>!anyOf(x.from)).length:0;
    h=LBL[k];body=o.map(x=>`<button class="act ${S.concl[k]===x.v?'on':''}" data-a="opt" data-v="${x.v}">${x.t}</button>`).join('')+(hid?`<p class="empty">อีก ${hid} คำยังไม่มีหลักฐานในแฟ้มพูดถึง</p>`:'')}
  else if(sheet.kind==='lie'){h='ยื่นหลักฐานแย้ง';const L=modal&&modal.st.lie;
    body=`<p class="empty">${L&&L.t?'คำพูดที่จะหักล้าง: '+L.t+' ':''}เลือกหลักฐานที่ขัดกับคำพูดนี้ ถ้าไม่ตรง เขาจะสบายใจขึ้น</p>`+S.clues.map(c=>`<button class="act" data-a="lieopt" data-c="${c}">${C[c].t}<small>${KN[C[c].k]}</small></button>`).join('')}
  else if(sheet.kind==='snoop'){const why=snoopRisk();h='ใช้กุญแจสำรองค้นห้อง';
    body=`<p class="risk ${why?'bad':''}">${why?'ตอนนี้จะถูกจับได้: '+why+' · ไม่ได้อะไร · ความไว้ใจ −12 · ถูกจับตา +6':'ตอนนี้ไม่มีใครเห็น · ความไว้ใจ −3 เพราะคุณรู้ว่าทำอะไรลงไป · ช่วงค่ำหรือถูกจับตาตั้งแต่ 30 จะถูกจับได้'}</p>`+
      snoopWho().map(w=>{const x=snoopNext(w);return `<button class="act" data-a="snoop" data-w="${w}" ${x?'':'disabled'}>${P[w].name} · ${P[w].room}<small>${x?'ใช้หนึ่งช่วง':'ไม่มีอะไรให้ค้นแล้ว'}</small></button>`}).join('')}
  else if(sheet.kind==='threat'){h='ขู่ไม่ต่อสัญญา';
    body=`<p class="risk bad">ความไว้ใจทั้งตึก −10 · คนที่ถูกขู่จะไม่ยอมคุยดีๆ กับคุณอีก เหลือแต่กดดัน · ใช้หนึ่งช่วง</p>`+
      Object.keys(P).filter(w=>threatWhy(w)!==null).map(w=>{const why=threatWhy(w);return `<button class="act" data-a="threat" data-w="${w}" ${why?'disabled':''}>${P[w].name} · ${P[w].room}<small>${why||(S.pw.threat[w]?'เคยขู่แล้ว':'บังคับให้เล่าเรื่องที่ยังเก็บไว้')}</small></button>`}).join('')}
  else if(sheet.kind==='cam'){h='ติดกล้องวงจรปิดหน้าหอ';
    body=`<p class="risk">ครั้งเดียว · −${CAMCOST.toLocaleString()} บาท · ใช้หนึ่งช่วง · ผู้เช่าไม่ชอบถูกถ่าย ความไว้ใจ −5 · ทุกเช้าจะได้ดูภาพของเมื่อคืน · เหตุการณ์กลางดึกทำให้ถูกจับตาน้อยลง 2</p><button class="act primary" data-a="camok">ติดกล้อง</button>`}
  el.className='on';el.innerHTML=`<div class="sheetbg" data-a="close"></div><div class="sheetbox" role="dialog" aria-label="${h}"><div class="sheethead"><h3>${h}</h3><button class="x" data-a="close">ปิด</button></div><div class="btns">${body}</div></div>`}
function render(){
  if(book)return renderBook();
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
  if(S.phase==='intro')m=`<div class="card"><span class="stampmark">ลับ</span><h2>${K.intro[0]}</h2>${K.intro.slice(1).map(p=>`<p>${p}</p>`).join('')}${mem().clues.length?`<p class="deja">${K.deja||'คุณรู้สึกเหมือนเคยยืนอยู่ตรงนี้มาก่อน บางประตูคุณจำได้ว่าต้องเคาะ บางคำคุณจำได้ว่าต้องถาม'}</p>`:''}</div><div class="btns"><button class="act primary" data-a="start">${K.startLabel}</button>${ORDER.length>1?`<button class="act" data-a="menu" style="justify-content:center">เลือกซีซัน</button>`:''}</div>`;
  else if(S.phase==='node'){const n=N[S.node](S);
    m=(S.after==='play'&&S.last&&S.last.title==='คืนผ่านไป'?`<p class="delta" style="color:var(--dim);margin:0 0 8px">${S.last.delta}</p>`+camCard(S.last):'')+(S.last&&S.last.chain?card(S.last,'',n.night):'')+
     (n.who?`<div class="talk">${face(n.who,96)}<div class="card ${n.night?'dark':''}" style="flex:1;margin:0"><span class="stampmark">${n.stamp||''}</span><h2>${n.title}</h2><p>${n.text}</p></div></div>`:card({title:n.title,text:n.text},n.stamp,n.night))+
     `<div class="btns">${n.choices.map((c,i)=>{const off=c.off&&c.off(S);return `<button class="act" data-a="pick" data-i="${i}" ${off?'disabled':''}>${c.l}${off||c.s?`<small>${off||c.s}</small>`:''}</button>`}).join('')}</div>`}
  else if(S.phase==='dusk')m=card(S.last)+`<div class="btns"><button class="act primary" data-a="dusk">ปิดไฟออฟฟิศ กลับห้อง</button></div>`;
  else if(S.phase==='sleep')m=card(S.last,'',1)+`<div class="btns"><button class="act primary" data-a="sleep">รอให้เช้า</button></div>`;
  else if(S.phase==='end'){const e=S.end,E=K.ENDS[e.id],found=ends();
    const txt=e.id==='goat'?K.GOAT[e.who]+K.goatTail:E[1],good=K.good.includes(e.id),nxt=ORDER[ORDER.indexOf(K.id)+1];
    const epi=(K.epi?K.epi(S,e):'')+ruleLine(),V=verdict(e);
    m=`<div class="card"><span class="stampmark">ปิดแฟ้ม</span><p class="delta">ตอนจบของคุณ</p><p class="endtitle">${E[0]}</p><div class="verdict ${V[0]}"><b>ผลการชี้ตัว: ${V[1]}</b><span>${V[2]}</span>${slotRows(e)}</div><p>${txt}${epi}</p>
     <p class="delta">หอของคุณ: ${grade()} · หลักฐาน ${S.clues.length}/${TOTAL} · ตอนจบที่เจอแล้ว ${found.length}/${Object.keys(K.ENDS).length}</p></div>
     ${good&&K.teaser?`<div class="card dark"><h2>ยังไม่จบ</h2><p>${K.teaser}</p></div>`:good?'':`<p class="empty">${K.hintEnd}</p>`}
     ${good&&nxt?`<div class="btns" style="margin-bottom:8px"><button class="act primary" data-a="season" data-id="${nxt}">เล่น${CASES[nxt].season}: ${CASES[nxt].title}</button></div>`:''}
     <div class="btns"><button class="act" data-a="share">ภาพสรุปไปแชร์</button><button class="act" data-a="copy">คัดลอกผลไปแชร์</button><button class="act" data-a="book">สมุดคดี</button><button class="act ${good&&nxt?'':'primary'}" data-a="restart">เล่นอีกรอบ</button></div><div class="toast" id="toast"></div>`}
  else if(modal){const {who,st}=modal,thr=S.pw.threat[who],dg=st.g&&st.g[2]&&st.g[2].clue&&gated(who)&&S.trust<GATE,hp=thr&&!st.p&&st.g;
    m=`<div class="talk">${face(who,96)}<div class="card" style="flex:1;margin:0"><h2>${P[who].name}</h2><p>${st.say}</p></div></div>
    <h3>คุณจะพูดอย่างไร</h3><div class="btns">${st.g?`<button class="act" data-a="ans" data-k="g" ${thr?'disabled':''}>${st.g[0]}<small>${thr?'ไม่ยอมคุยดีๆ กับคุณแล้ว':dg?'ความไว้ใจไม่ถึง '+GATE+' อาจโดนเลี่ยง':'ถามดี'}</small></button>`:''}${st.p?`<button class="act" data-a="ans" data-k="p">${st.p[0]}<small>กดดัน · ถูกจับตา +3</small></button>`:''}${hp?`<button class="act" data-a="ans" data-k="h">${harsh(st)[0]}<small>กดดัน · ถูกจับตา +3 · ไว้ใจ −2</small></button>`:''}${lieOpen()?`<button class="act" data-a="lie" ${S.clues.length?'':'disabled'}>ยื่นหลักฐานแย้ง<small>${S.clues.length?'ไม่ต้องกดดัน ถ้าหลักฐานตรง':'ยังไม่มีหลักฐาน'}</small></button>`:''}${memoOn(st)?`<button class="act memo" data-a="ans" data-k="m">${st.memo.label}<small>ลางสังหรณ์ · เคยรู้ในรอบก่อน</small></button>`:''}<button class="act" data-a="back">ยังไม่คุยตอนนี้</button></div>`}
  else if(S.tab==='dorm'){const pw=K.snoop||K.cam,cw=camWhy();
    m=card(S.last)+`<h3>ตรวจสถานที่ (ใช้หนึ่งช่วงเวลา)</h3><div class="btns">`+PLACES.map(p=>{const n=S.place[p.id]||0,st=stepOf(p),done=!st,gone=st&&st.gone&&st.gone(S),lock=!anyOf(p.need)||(st&&!anyOf(st.need));
      return `<button class="act" data-a="ins" data-id="${p.id}" ${done||gone||lock||!play?'disabled':''}>${p.name}<small>${done?'ตรวจครบแล้ว':gone?gone:!anyOf(p.need)?p.hint:lock?st.hint:n?'ดูให้ละเอียดขึ้น':''}</small></button>`}).join('')+`</div>
     <h3>ดูแลหอ (ใช้หนึ่งช่วงเวลา)</h3><div class="btns">
     <button class="act" data-a="mg" data-k="fix" ${S.money<800||!play?'disabled':''}>ซ่อมแซมหอ<small>−800 · สภาพหอ +12 · ไว้ใจ +3</small></button>
     <button class="act" data-a="mg" data-k="meal" ${S.money<400||!play?'disabled':''}>ทำกับข้าวเลี้ยงผู้เช่า<small>−400 · ความไว้ใจ +8</small></button>
     <button class="act" data-a="mg" data-k="rent" ${!play?'disabled':''}>ตามเก็บค่าเช่าค้าง<small>+1,500 · ความไว้ใจ −6</small></button>
     <button class="act" data-a="mg" data-k="low" ${!play||S.heat<10?'disabled':''}>ทำตัวเงียบๆ หนึ่งช่วง<small>ถูกจับตา −12</small></button></div>`+
     (pw?`<h3>อำนาจเจ้าของหอ (มีราคาที่ต้องจ่าย)</h3><div class="btns">`+
      (K.snoop?`<button class="act" data-a="sheet" data-s="snoop" ${!play||!snoopWho().some(snoopNext)?'disabled':''}>ใช้กุญแจสำรองค้นห้อง<small>${snoopRisk()?'ตอนนี้จะถูกจับได้':'ไว้ใจ −3 ถ้าไม่มีใครเห็น'}</small></button>`:'')+
      `<button class="act" data-a="sheet" data-s="threat" ${!play?'disabled':''}>ขู่ไม่ต่อสัญญา<small>ไว้ใจทั้งตึก −10</small></button>`+
      (K.cam?`<button class="act" data-a="sheet" data-s="cam" ${cw?'disabled':''}>ติดกล้องวงจรปิดหน้าหอ<small>${cw&&cw!=='-'?cw:'−1,500 · ไว้ใจ −5 · ครั้งเดียว'}</small></button>`:'')+`</div>`:'')}
  else if(S.tab==='people'){
    const row=w=>{const p=P[w];if(p.show&&!p.show(S))return'';const st=stage(w),done=!st;let why='';
      if(done)why='เล่าหมดแล้ว';else if(p.avail&&!p.avail(S))why=p.lock(S);else if(st.until&&S.day>st.until)why=st.gone;else if(!anyOf(st.need))why='ยังไม่มีเรื่องจะถามเพิ่ม';else if(st.cond&&!st.cond(S))why=st.lock;else if(S.trust<25&&gated(w))why='ไม่ยอมคุยด้วย';
      const hw=K.hint&&K.hint.who===w?hintWhy():null;
      return `<div class="person">${face(w,72)}<div class="info"><b>${p.name} · ${p.room}</b><span>${p.role}</span><span style="color:var(--lamp)">${why}${S.pw.threat[w]?(why?' · ':'')+'ถูกคุณขู่ ไม่ยอมคุยดีๆ':''}</span>${hw!==null?`<span>${K.hint.label||'เปิดไพ่'} ${hintCost().toLocaleString()} บาท · วันละครั้ง${hw&&hw!=='-'?' · '+hw:''}</span>`:''}</div><div style="display:grid;gap:6px"><button data-a="talk" data-w="${w}" ${why||!play?'disabled':''}>${p.phone?'โทร':'คุย'}</button>${hw!==null?`<button data-a="hint" ${hw?'disabled':''}>ดูดวง</button>`:''}</div></div>`};
    const ks=Object.keys(P);
    m=(S.trust<25?`<div class="card"><h2>ไม่มีใครอยากคุยด้วย</h2><p>ความไว้ใจต่ำกว่า 25 ผู้เช่าปิดประตูใส่คุณ ถ้าตกถึง 10 ตอนสิ้นวัน ป้าจะให้คุณออก ลองทำกับข้าวเลี้ยงผู้เช่าหรือซ่อมแซมหอ</p></div>`:'')+
      `<h3>ผู้ต้องสงสัย</h3>`+ks.filter(w=>P[w].kind==='s').map(row).join('')+`<h3>พยาน</h3>`+ks.filter(w=>P[w].kind==='w').map(row).join('')}
  else if(S.tab==='file'){
    const can=canAccuse(),bl=allLies().filter(l=>S.broke.includes(l.id)),strike=new Set(bl.map(l=>l.L.stmt).filter(Boolean));
    const grp=k=>{const a=S.clues.filter(c=>C[c].k===k);return a.length?`<h3>${KN[k]} (${a.length})</h3>`+a.map(c=>`<div class="clue ${C[c].boss?'boss':C[c].hand?'hand':''} ${fresh_clues.includes(c)?'new':''} ${strike.has(c)?'broken':''}"><b>${C[c].t}</b>${C[c].d}${strike.has(c)?'<em>หักล้างแล้ว</em>':''}</div>`).join(''):''};
    const old=mem().clues.filter(c=>C[c]&&!has(c));
    m=(S.phase==='accuse'?card(S.last,'คืนสุดท้าย',1):'')+`<div class="tagrow"><span>หลักฐาน ${S.clues.length}/${TOTAL}</span><span><i style="background:var(--lamp)"></i>${K.tags.hand} ${K.cnt(S,'hand')}</span><span><i style="background:var(--stamp)"></i>${K.tags.boss} ${K.cnt(S,'boss')}</span></div>`+
     (S.clues.length?grp('obj')+grp('doc')+grp('say'):`<p class="empty">${K.emptyFile}</p>`)+
     (bl.length?`<h3>คำโกหกที่หักล้างแล้ว (${bl.length})</h3>`+bl.map(l=>`<div class="clue lie"><b><s>${l.L.t||P[l.w].name}</s></b>${P[l.w].name} · หักล้างแล้ว</div>`).join(''):'')+
     (old.length?`<h3>เคยรู้ในรอบก่อน (${old.length}) ไม่นับเป็นหลักฐาน</h3>`+old.map(c=>`<div class="clue mem"><b>${C[c].t}</b>เคยรู้ในรอบก่อน รอบนี้ยังต้องหาใหม่</div>`).join(''):'')+
     (CO()?concl():`<h3>ชี้ตัว</h3>`+(can?`<p class="empty">${K.accuseHint}</p><div class="btns">${sus().map(w=>`<button class="act danger" data-a="acc" data-w="${w}">${P[w].name} · ${P[w].room}</button>`).join('')}</div>`:`<p class="empty">ชี้ตัวได้ตั้งแต่วันที่ 4 เป็นต้นไป</p>`));
    fresh_clues=[]}
  $('main').innerHTML=m;renderSheet();paint();SFX.ambient({night:ng,heat:S.heat,open:(K.open||['ext','park','shop']).includes(S.scene),on:inGame,tense:S.phase==='node'&&ng});
}
const STILL=new Set(['slot','opt','close','sheet','lie','mute','forget']);
document.addEventListener('click',ev=>{const b=ev.target.closest('button,[data-a=close]');if(!b||b.disabled)return;const d=b.dataset;SFX.unlock();
  if(d.a==='mute'){b.textContent=SFX.toggle()?'เสียง: ปิด':'เสียง: เปิด';return}
  SFX.play('click');
  if(d.tab){S.tab=d.tab;modal=null;sheet=null;if(d.tab==='dorm'&&S.phase==='play')S.scene=S.scene||'ext';render();return}
  switch(d.a){
   case'start':S.phase='play';S.last={title:K.first[0],text:K.first[1],delta:''};save();render();break;
   case'menu':menu=true;book=false;render();break;
   case'book':bookFrom=menu?'menu':'game';book=true;render();break;
   case'bookback':book=false;menu=bookFrom==='menu';render();break;
   case'forget':try{localStorage.removeItem(CASES[d.id].save+'_mem')}catch(e){}render();break;
   case'season':menu=false;book=false;load(d.id);modal=null;sheet=null;S=fresh();restore();render();break;
   case'pick':pick(+d.i);break;
   case'dusk':enter(K.night[S.day],'sleep');save();render();break;
   case'sleep':nextDay();break;
   case'talk':talk(d.w);break;case'ans':answer(d.k);break;case'back':modal=null;sheet=null;render();break;
   case'lie':sheet={kind:'lie'};render();break;case'lieopt':present(d.c);break;
   case'slot':sheet={kind:'slot',k:d.k};render();break;
   case'opt':S.concl[sheet.k]=d.v;sheet=null;save();render();break;
   case'close':sheet=null;render();break;
   case'sheet':sheet={kind:d.s};render();break;
   case'snoop':snoop(d.w);break;case'threat':threaten(d.w);break;case'camok':cam();break;
   case'review':review();break;case'submit':submit();break;
   case'ins':inspect(d.id);break;case'hint':hint();break;case'mg':manage(d.k);break;case'acc':accuse(d.w);break;
   case'restart':S=fresh();modal=null;sheet=null;save();render();break;
   case'share':share();break;
   case'copy':{const sc=S.sub&&CO()?` สรุปถูก ${score(S.sub).n}/4`:'',t=`${K.title} ${K.season}: ฉันได้ตอนจบ “${K.ENDS[S.end.id][0]}” หอของฉันคือ${grade()} เก็บหลักฐานได้ ${S.clues.length}/${TOTAL}${sc}`;
     (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>$('toast').textContent='คัดลอกแล้ว',()=>$('toast').textContent=t);break}
  }
  if(!STILL.has(d.a))window.scrollTo({top:0,behavior:'smooth'});
});
const g=$('cv').getContext('2d');let tick=0;
function paint(){window.drawScene(g,book||menu||S.phase==='intro'||S.phase==='end'?(K.home||'ext'):S.scene,tick,isNight(),S.slot)}
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)setInterval(()=>{tick++;paint()},110);
// เซฟเก่าอาจไม่มีตัวละคร หลักฐาน หรือช่องข้อมูลใหม่: เติมค่าเริ่มต้นและตัดหลักฐานที่ไม่รู้จักทิ้ง
function revive(s){const f=fresh(),o=Object.assign(f,s);o.talk={...f.talk,...(s.talk||{})};o.flags={...(s.flags||{})};o.place={...(s.place||{})};
  o.concl={...fresh().concl,...(s.concl||{})};const pw=s.pw||{};o.pw={...fresh().pw,...pw,threat:{...(pw.threat||{})}};o.used={...fresh().used,...(s.used||{})};
  o.broke=Array.isArray(s.broke)?s.broke.slice():[];o.dlog=Array.isArray(s.dlog)?s.dlog:[];
  o.clues=(s.clues||[]).filter(c=>C[c]);if(o.node&&!N[o.node]){o.node=null;o.phase='play'}return o}
function restore(){try{const s=JSON.parse(localStorage.getItem(SAVE)||'null');if(s&&s.v===2)S=revive(s)}catch(e){}}
function renderMenu(){$('chip').textContent='เลือกซีซัน';$('pips').innerHTML='';$('stats').innerHTML='';$('nav').style.display='none';$('sheet').innerHTML='';
  $('main').innerHTML=`<div class="btns" style="margin-bottom:12px"><button class="act" data-a="book" style="justify-content:center">สมุดคดี: ตอนจบและความสำเร็จ</button></div>`+ORDER.map((id,i)=>{const c=CASES[id],f=endsOf(c.save),prev=i&&CASES[ORDER[i-1]],pg=prev&&endsOf(prev.save).some(x=>prev.good.includes(x)),mm=LS.get(c.save+'_mem',null);
    return `<div class="card"><span class="stampmark">${c.season}</span><h2>${c.title}</h2><p>${c.blurb}</p><p class="delta">ตอนจบที่เจอแล้ว ${f.length}/${Object.keys(c.ENDS).length}${prev&&!pg?' · แนะนำให้ปิดคดี'+prev.season+' ก่อน เรื่องต่อกัน':''}${mm&&mm.clues&&mm.clues.length?' · จำหลักฐานจากรอบก่อนได้ '+mm.clues.length+' ชิ้น':''}</p></div>
    <div class="btns" style="margin-bottom:14px"><button class="act ${id===K.id?'primary':''}" data-a="season" data-id="${id}" style="justify-content:center">${id===K.id?'เล่นต่อ':'เปิดแฟ้มนี้'}</button>${mm&&mm.clues&&mm.clues.length?`<button class="act" data-a="forget" data-id="${id}">ล้างความจำ${c.season}<small>รอบหน้าเริ่มเหมือนไม่เคยเล่น</small></button>`:''}</div>`}).join('');paint()}
function renderBook(){$('chip').textContent='สมุดคดี';$('pips').innerHTML='';$('stats').innerHTML='';$('nav').style.display='none';$('sheet').innerHTML='';
  const got=achAll(),ach=a=>`<div class="ach ${got[a.key]?'on':''}"><b>${got[a.key]?a.t:a.t}</b><span>${a.d}</span><i>${got[a.key]?'ได้แล้ว':'ยังไม่ได้'}</i></div>`;
  $('main').innerHTML=`<div class="btns" style="margin-bottom:10px"><button class="act" data-a="bookback" style="justify-content:center">กลับ</button></div>`+
   ORDER.map(id=>{const c=CASES[id],f=endsOf(c.save),gs=LS.get(c.save+'_goats',[]),hints=c.endHints||{};
    return `<h3>${c.season} · ${c.title} · ตอนจบ ${f.length}/${Object.keys(c.ENDS).length}</h3><div class="ends">`+Object.keys(c.ENDS).map(k=>`<div class="endc ${f.includes(k)?'on':''}"><b>${f.includes(k)?c.ENDS[k][0]:'???'}</b><span>${f.includes(k)?(c.good.includes(k)?'ตอนจบดี':k==='goat'?'ชี้ผิดตัวแล้ว '+gs.filter(w=>c.GOAT[w]).length+' จาก '+Object.keys(c.GOAT).length+' คน':'เจอแล้ว'):(hints[k]||'ยังไม่เคยเจอ')}</span></div>`).join('')+`</div>`+
     ((c.ach||[]).length?`<div class="achs">${c.ach.map(a=>ach({...a,key:c.id+'_'+a.id})).join('')}</div>`:'')}).join('')+
   `<h3>ความสำเร็จ ${ACH.filter(a=>got[a.id]).length}/${ACH.length}</h3><div class="achs">${ACH.map(a=>ach({...a,key:a.id})).join('')}</div>`;paint()}
function start(d){try{if(d&&d.v===2&&d._case){load(d._case);S=revive(d);delete S._case}else restore()}catch(e){}render()}
window.__game={get S(){return S},hintTarget:()=>K.hint?hintTarget():null,score:c=>CO()?score(c||S.concl):null,lies:allLies,mem,shareCard,achAll,ACH};
$('mute').textContent=SFX.muted?'เสียง: ปิด':'เสียง: เปิด';
window.claude?.hot?.snapshot?.(()=>({...S,_case:K.id}));
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
})();
