// node tests/undef.js [s1,s2,...]  กดทุกคำตอบจริงบนหน้าจอทุกตอน แล้วตรวจว่าไม่มีคำว่า undefined / null / NaN และชื่อคนไม่ใช่รหัส
// ครอบคลุม: เรื่องร้องเรียนในไลน์ทั้งสี่ปุ่ม แชตส่วนตัว เรื่องส่วนตัวทุกขั้น ทุกฉากและทุกทางเลือก ทุกสถานที่ ทุกบทคุย บันทึกย้อนหลัง
const {chromium}=require('playwright');const path=require('path'),{INPAGE}=require('./lib');
const EPS=(process.argv[2]||Array.from({length:16},(_,i)=>'s'+(i+1)).join()).split(',');
(async()=>{const b=await chromium.launch();let n=0,bad=0;
const one=async id=>{const c=await b.newContext({viewport:{width:360,height:740}}),p=await c.newPage(),er=[];p.on('pageerror',e=>er.push(e.message));await p.addInitScript(INPAGE);await p.addInitScript(id=>localStorage.setItem('dormcase_cur',id),id);
 await p.goto('file://'+path.join(__dirname,'..','index.html')+'?norand=1&seed=1&nomg=1');await p.waitForFunction(id=>window.CASE&&CASE.id===id&&CASE.C&&__game.S,id,{timeout:9000});
 const r=await p.evaluate(()=>{const K=CASE,out=[],cnt={},base=JSON.stringify(__game.S),BAD=/undefined|\bnull\b|NaN|\[object|=>/;let n=0;
  const reset=o=>{const S=__game.S;Object.keys(S).forEach(k=>delete S[k]);Object.assign(S,JSON.parse(base),{day:3,phase:'play',trust:80,money:5000,cond:70,heat:5},o||{});const t=S.tab,sc=S.scene;__game.render();if(S.phase==='play'){document.querySelector('#sheet [data-a=close]')?.click();document.querySelector(`[data-tab=${t||'dorm'}]`).click();S.scene=sc}};
  const chk=(kind,t)=>{n++;cnt[kind.split(' ')[0]]=(cnt[kind.split(' ')[0]]||0)+1;const x=document.querySelector('#main').innerText+' '+document.querySelector('#sheet').innerText+' '+document.querySelector('#stats').innerText,m=BAD.exec(x);if(m)out.push(kind+': '+x.slice(Math.max(0,m.index-40),m.index+40).replace(/\n/g,' '));
    document.querySelectorAll('.msg b').forEach(e=>{if(/^[a-z][a-z0-9_]*$/.test(e.textContent))out.push(kind+': ชื่อคนเป็นรหัส '+e.textContent)})};
  const q=s=>document.querySelector(s),chat=o=>({d:3,ms:[],mm:0,q:null,qa:null,dm:null,da:null,...o});
  for(const x of (K.chat||{}).quarrels||[])for(const k of ['mediate','fine','ignore','stir']){reset({phase:'chat',chat:chat({q:x.id,qt:x.m.map(()=>'20:00')})});chk('ร้องเรียน '+x.id);const e=q(`[data-a=qans][data-k=${k}]`);if(!e||e.disabled){out.push('ร้องเรียน '+x.id+' ไม่มีปุ่ม '+k);continue}e.click();chk('ร้องเรียน '+x.id+'.'+k);
    const own=(__game.S.chat.qa||{ms:[[]]}).ms[0][1];if(typeof x.r[k]!=='string'&&typeof x.r[k]!=='function'||!own)out.push('คดีไม่ได้เขียนคำตอบ '+x.id+'.'+k)}
  for(const x of (K.chat||{}).pm||[])x.opts.forEach((o,i)=>{const T=t=>typeof t==='function'?t(__game.S):t;reset({phase:'chat'});let m;try{m=x.m.map(T)}catch(e){out.push('แชตส่วนตัว '+x.id+' '+e.message);return}reset({phase:'chat',chat:chat({pv:x.id,pvm:m,pvOpen:1})});chk('แชตส่วนตัว '+x.id);const e=document.querySelectorAll('[data-a=pmans]')[i];if(e&&!e.disabled){e.click();chk('แชตส่วนตัว '+x.id+'.'+i)}});
  for(const l of (K.chat||{}).lines||[]){let L;reset();if(l.read){const y=(l.m||l.ms||[[l.w]])[0];reset({phase:'chat',chat:chat({ms:[['read',y[0],'20:00']]})});chk('ไลน์ '+l.id);continue}try{L=(l.m||l.ms||[[l.w,l.t]]).map(y=>[y[0],typeof y[1]==='function'?y[1](__game.S):y[1],'20:00'])}catch(e){continue}reset({phase:'chat',chat:chat({ms:L})});chk('ไลน์ '+l.id)}
  for(const w of Object.keys(K.arcs||{}))K.arcs[w].beats.forEach((bt,i)=>bt.opts.forEach((o,j)=>{if(!i){reset({phase:'chat',arc:{},chat:chat({dm:w,dt:'20:00'})});const e=document.querySelectorAll('[data-a=dmans]')[j];if(e){chk('เรื่องส่วนตัว '+w);e.click();chk('เรื่องส่วนตัว '+w+i+j)}}
    else{reset({tab:'people',arc:{[w]:{b:i,m:1,d:1}},scene:'ext'});const e=q(`[data-a=arc][data-w=${w}]`);if(e){e.click();const z=document.querySelectorAll('[data-a=arcopt]')[j];if(z){chk('เรื่องส่วนตัว '+w);z.click();chk('เรื่องส่วนตัว '+w+i+j)}}}}));
  for(const k of Object.keys(K.N)){let nd;reset({node:k,after:'play'});try{nd=K.N[k](__game.S)}catch(e){continue}if(!nd||!nd.choices)continue;nd.choices.forEach((_,i)=>{try{reset({phase:'node',node:k,after:'play'});chk('ฉาก '+k);const e=q(`[data-a=pick][data-i="${i}"]`);if(e&&!e.disabled){e.click();chk('ฉาก '+k+'.'+i)}}catch(e){out.push('ฉาก '+k+'.'+i+' '+e.message)}})}
  // ทุกบทคุยและทุกสถานที่ที่กดได้ เมื่อมีหลักฐานครบ
  const all=Object.keys(K.C);for(const cl of [[],all]){reset({tab:'people',clues:cl.slice()});const N=[...document.querySelectorAll('[data-a=talk]:not([disabled])')].length;for(let i=0;i<N;i++)for(let j=0;j<4;j++){reset({tab:'people',clues:cl.slice()});const e=document.querySelectorAll('[data-a=talk]:not([disabled])')[i];if(!e)break;e.click();chk('คุย '+i);const z=document.querySelectorAll('[data-a=ans]:not([disabled])')[j];if(!z)break;z.click();chk('คุย '+i+'.'+j)}
   reset({tab:'dorm',clues:cl.slice()});const M=document.querySelectorAll('#main .act:not([disabled])').length;for(let i=0;i<M;i++){reset({tab:'dorm',clues:cl.slice()});const e=document.querySelectorAll('#main .act:not([disabled])')[i];if(!e)break;const l=e.textContent.slice(0,20);e.click();chk('สถานที่ '+l)}
   reset({tab:'file',clues:cl.slice()});chk('แฟ้ม')}
  // บันทึกแชตเก่าที่เคยเก็บช่องว่างไว้ ต้องอ่านได้
  reset({tab:'dorm',chatLog:[{d:1,ms:[['me',null,'21:11'],['me','undefined','21:12']]}]});q('[data-s=chatlog]')?.click();chk('ย้อนหลัง');
  return {n,out:[...new Set(out)],cnt}});
 n+=r.n;bad+=r.out.length+er.length;console.log(`${r.out.length||er.length?'FAIL':'ok  '} ${id} ${r.n} จอ ${JSON.stringify(r.cnt)}`);r.out.slice(0,25).forEach(x=>console.log('   FAIL',id,x));if(er.length)console.log('   FAIL error',[...new Set(er)].slice(0,4));await c.close()};
const L=EPS.slice();await Promise.all([1,2,3].map(async()=>{while(L.length)await one(L.shift())}));
await b.close();console.log(`undef: ${n} จอ พลาด ${bad}`);process.exit(bad?1:0)})();
