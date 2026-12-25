// node tests/bot.js [games=200] [season=s1|s2|s3|s4|s5|s6|...|s15]  บอตสี่แบบเล่นซ้ำ ดูข้อผิดพลาด ทางตัน และการกระจายของตอนจบ
// ความจำข้ามรอบสะสมระหว่างเกมเหมือนผู้เล่นจริง ตั้ง NOMEM=1 เพื่อล้างความจำทุกเกม
// hint = แบบ smart ที่จ่ายแม่หมอเปิดไพ่วันเว้นวัน แล้วทำตามคำทำนายจนกว่าเป้าจะหมด
// ปิดคดีด้วยแบบฟอร์มสรุปคดี: smart/naive/hint เลือกคำที่ถูกเมื่อหลักฐานเปิดให้เลือก random สุ่มทุกช่อง
// ไลน์กลุ่มตอนเย็น (รวมแชตส่วนตัว): smart/hint ไกล่เกลี่ยเมื่อมีเงิน ไม่งั้นปรับเงินหรือทำเป็นไม่เห็น ตอบข้อความส่วนตัวแบบให้เรื่องเดินต่อ naive/random สุ่ม
// เรื่องส่วนตัว: smart/hint คุยต่อเมื่อปุ่มเปิดอยู่ (ครึ่งหนึ่งของโอกาส) และเลือกทางที่เรื่องเดินต่อ random สุ่มรวมไว้ในกองการกระทำ naive ไม่สนใจ
// ARCP=0.5 โอกาสที่ smart/hint จะคุยเรื่องส่วนตัวเมื่อปุ่มเปิดอยู่ · Q=?norand=1 ต่อท้าย URL (เช่นปิดเหตุสุ่มเพื่อเทียบ)
// smart/hint จับโกหกเมื่อมีหลักฐานที่ตรง และใช้ลางสังหรณ์ smart ค้นห้องบ้างเมื่อไม่เสี่ยง random สุ่มใช้คำโกหกและอำนาจเจ้าของหอด้วย
const {INPAGE,TRUE:FORM}=require('./lib');
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.addInitScript(INPAGE);
const errs=[];p.on('pageerror',e=>errs.push(e.message));
const N=+process.argv[2]||200,season=process.argv[3]||'s1';
// ผู้ร้ายจริงของแต่ละตอน: บอต "smart" ชี้ boss เมื่อ boss>=4 ไม่งั้นชี้ hand เมื่อ hand>=4
const TRUTH={s42:{boss:'renu',hand:'dam'},s41:{boss:'box',hand:'kok'},s40:{boss:'k1',hand:'yam'},s39:{boss:'thid',hand:'mali'},s38:{boss:'term',hand:'met'},s37:{boss:'songyot',hand:'mike'},s36:{boss:'wiw',hand:'pkan'},s35:{boss:'big',hand:'jeporn'},s34:{boss:'bpong',hand:'nabdao'},s33:{boss:'dahla',hand:'maiprom'},s32:{boss:'sompong',hand:'montri'},s31:{boss:'dech',hand:'wangdee'},s30:{boss:'narong',hand:'chuen'},s29:{boss:'sri',hand:'diw'},s28:{boss:'ote',hand:'boon'},s27:{boss:'boon',hand:'wan'},s26:{boss:'tas',hand:'bas'},s25:{boss:'nuay',hand:'eua'},s24:{boss:'joi',hand:'klin'},s23:{boss:'darani',hand:'theem'},s22:{boss:'wasan',hand:'darani'},s21:{boss:'loet',hand:'choei'},s20:{boss:'ampai',hand:'thawat'},s19:{boss:'thaen',hand:'phat'},s18:{boss:'toey',hand:'joe'},s17:{boss:'pat',hand:'wari'},s16:{boss:'tham',hand:'prang'},s15:{boss:'kong',hand:'pran'},s14:{boss:'darin',hand:'chet'},s13:{boss:'kwan',hand:'wat'},s12:{boss:'nawin',hand:'dan'},s11:{boss:'pun',hand:'pun'},s1:{boss:'wit',hand:'chom'},s2:{boss:'kru',hand:'thana'},s3:{boss:'nat',hand:'fon'},s4:{boss:'wira',hand:'jo'},s5:{boss:'lamduan',hand:'moo'},s6:{boss:'pakin',hand:'tle'},s7:{boss:'oat',hand:'mai'},s8:{boss:'ochit',hand:'wira'},s9:{boss:'pim',hand:'por'},s10:{boss:'wira',hand:'lock'}}[season],TF=FORM[season];
await p.addInitScript(id=>{try{localStorage.setItem('dormcase_cur',id)}catch(e){}},season);
await p.goto('file://'+process.cwd()+'/index.html'+(process.env.Q||''));
if(await p.evaluate(()=>CASE.id)!==season)throw new Error('season not loaded: '+season);
for(const mode of (process.env.MODES||'smart,naive,random,hint').split(',')){
 // CHUNK=จำนวนเกมต่อการโหลดหน้าหนึ่งครั้ง (ความจำข้ามรอบยังอยู่ใน localStorage) · s12 และ s13 ค่าเริ่มต้น 25 เพราะรันยาวในหน้าเดียวแล้วแท็บล่มจากหน่วยความจำ
 const CHUNK=+process.env.CHUNK||(season==='s14'||season==='s17'||season==='s18'||season==='s19'||/^s([2-4]\d)$/.test(season)?10:season==='s15'?25:season==='s12'||season==='s13'?25:N),res=[];
 for(let done=0;done<N;done+=CHUNK){if(done)await p.reload();
 res.push(...await p.evaluate(({mode,N,TRUTH,TF,NOMEM,ARCP,NOFOCUS})=>{
  const modal=()=>!!document.querySelector('.talk'),R=a=>a[Math.random()*a.length|0],q=s=>[...document.querySelectorAll(s)].filter(b=>!b.disabled);
  const key=name=>Object.keys(CASE.P).find(k=>CASE.P[k].name===name),lb2=b=>(b.querySelector('small')||{}).textContent||'';
  // ซีซั่น 6 ขึ้นไป: แผ่นสามคำถาม (K.ask) คนเก่งรอของที่ตรงแล้วค่อยตอบ คนทั่วไปลองเมื่อมีของพูดถึงเรื่องนั้น พลาดได้และเสียเวลา · ปุ่มไปไหนต่อ (K.next) กดแล้วเดินตาม
  const ask30=(S,mode)=>{const L=CASE.ask;if(!L)return false;const x=L.find(q=>!((S.ask||{})[q.id]||{}).ok);if(!x)return false;const have=x.pool.filter(c=>S.clues.includes(c)),ev=x.ev.filter(c=>S.clues.includes(c));if(!have.length)return false;
    if(Math.random()>=(mode==='random'?.08:ev.length?(mode==='smart'?.7:mode==='hint'?.55:.35):(mode==='naive'?.12:.06)))return false;
    document.querySelector('[data-tab=dorm]').click();const o=q('[data-a=sheet][data-s=ask]')[0];if(!o)return false;o.click();const err=Math.random()<(mode==='random'?.85:mode==='naive'?.5:mode==='smart'?.25:.3);
    q(`#sheet [data-a=aska][data-v=${err?R(x.opts).id:x.a}]`)[0]?.click();q(`#sheet [data-a=aske][data-v=${err||!ev.length?R(have):R(ev)}]`)[0]?.click();const g=q('#sheet [data-a=askgo]')[0];if(g)g.click();document.querySelector('#sheet [data-a=close]')?.click();return !!g};
  const next30=(S,mode)=>{if(!CASE.next||mode==='random'||Math.random()>=(mode==='smart'?.4:mode==='hint'?.3:.3))return false;document.querySelector('[data-tab=dorm]').click();if(!(S.nx&&S.nx.d===S.day)){const b=q('[data-a=nextgo]')[0];if(!b)return false;b.click()}
    const L=((__game.S.nx||{}).l||[]).slice().sort(()=>Math.random()-.5);for(const t of L){const pl=CASE.PLACES.find(x=>x.name===t),w=Object.keys(CASE.P).find(k=>t==='คุยกับ'+CASE.P[k].name);
      if(pl){document.querySelector('[data-tab=dorm]').click();const b=q(`[data-a=ins][data-id=${pl.id}]`)[0];if(b){b.click();return true}}if(w){document.querySelector('[data-tab=people]').click();const b=q(`[data-a=talk][data-w=${w}]`)[0];if(b){b.click();return true}}}return false};
  const cars30=(S,mode)=>{if(!CASE.carsOn||!CASE.carsOn(S)||S.clues.includes('order')||Math.random()>=(mode==='random'?.08:mode==='naive'?.3:mode==='smart'?.6:.5))return false;document.querySelector('[data-tab=dorm]').click();const o=q('[data-a=sheet][data-s=cars]')[0];if(!o)return false;o.click();
    const to=Math.random()<(mode==='random'?.75:mode==='naive'?.45:mode==='smart'?.2:.3)?R([2,3,4,5]):2;for(let i=0;i<5&&((__game.S.cr||{}).p||6)>to;i++)q('#sheet [data-k=mv][data-v="-1"]')[0]?.click();for(let i=0;i<5&&((__game.S.cr||{}).p||6)<to;i++)q('#sheet [data-k=mv][data-v="1"]')[0]?.click();q('#sheet [data-k=ok]')[0]?.click();document.querySelector('#sheet [data-a=close]')?.click();return true};
  const scale31=(S,mode)=>{if(!CASE.scaleOn||!CASE.scaleOn(S)||S.clues.includes('swap')||Math.random()>=(mode==='random'?.08:mode==='naive'?.3:mode==='smart'?.6:.5))return false;document.querySelector('[data-tab=dorm]').click();const o=q('[data-a=sheet][data-s=scale]')[0];if(!o)return false;o.click();
    const er=mode==='random'?.75:mode==='naive'?.4:mode==='smart'?.15:.25,al=Object.keys(CASE.IN);CASE.SWOK.forEach((k,i)=>{const w=Math.random()<er?R(al):k;if(((__game.S.sw||{}).v||[])[i]!==w)q(`#sheet [data-k=sw][data-i="${i}"][data-v=${w}]`)[0]?.click()});const g=q('#sheet [data-a=kx][data-k=ok]')[0];if(g&&!g.disabled)g.click();document.querySelector('#sheet [data-a=close]')?.click();return true};
  const roll33=(S,mode)=>{if(!CASE.rollOn||!CASE.rollOn(S)||S.clues.includes('proxy')||Math.random()>=(mode==='random'?.08:mode==='naive'?.3:mode==='smart'?.6:.5))return false;document.querySelector('[data-tab=dorm]').click();const o=q('[data-a=sheet][data-s=roll]')[0];if(!o)return false;o.click();
    const er=mode==='random'?.5:mode==='naive'?.25:mode==='smart'?.08:.14;CASE.ROK.forEach((k,i)=>{const w=Math.random()<er?1+k%3:k;if(((__game.S.rl||{}).v||[])[i]!==w)q(`#sheet [data-k=rl][data-i="${i}"][data-v="${w}"]`)[0]?.click()});const g=q('#sheet [data-a=kx][data-k=ok]')[0];if(g&&!g.disabled)g.click();document.querySelector('#sheet [data-a=close]')?.click();return true};
  const takes34=(S,mode)=>{if(!CASE.takesOn||!CASE.takesOn(S)||S.clues.includes('swap')||Math.random()>=(mode==='random'?.08:mode==='naive'?.3:mode==='smart'?.6:.5))return false;document.querySelector('[data-tab=dorm]').click();const o=q('[data-a=sheet][data-s=takes]')[0];if(!o)return false;o.click();
    const er=mode==='random'?.5:mode==='naive'?.22:mode==='smart'?.07:.12;CASE.TKO.forEach((k,i)=>{const w=Math.random()<er?1+k%4:k;if(((__game.S.tk||{}).v||[])[i]!==w)q(`#sheet [data-k=tk][data-i="${i}"][data-v="${w}"]`)[0]?.click()});CASE.TKW.forEach((k,i)=>{const w=Math.random()<er?1+k%3:k;if(((__game.S.tk||{}).w||[])[i]!==w)q(`#sheet [data-k=tw][data-i="${i}"][data-v="${w}"]`)[0]?.click()});const g=q('#sheet [data-a=kx][data-k=ok]')[0];if(g&&!g.disabled)g.click();document.querySelector('#sheet [data-a=close]')?.click();return true};
  const DN={s36:['duo',1,4,'one36'],s37:['shots',2,3,'one37'],s38:['book',2,3,'two38'],s39:['book',4,3,'two39'],s40:['book',4,3,'two40'],s41:['book',4,3,'two41'],s42:['book',2,3,'two42']}[CASE.id],DS=()=>__game.S[DN[0]];
  const duo36=(S,mode)=>{if(!CASE.duoOn||!CASE.duoOn(S)||!CASE.duoReady(S)||S.clues.includes(DN[3])||Math.random()>=(mode==='random'?.08:mode==='naive'?.3:mode==='smart'?.6:.5))return false;document.querySelector('[data-tab=dorm]').click();const o=q('[data-a=sheet][data-s='+DN[0]+']')[0];if(!o)return false;o.click();
    const er=mode==='random'?.5:mode==='naive'?.22:mode==='smart'?.06:.12;for(const i of CASE.duRow(S)){const t=CASE.DUA[i],w=Math.random()<er?1+t%DN[2]:t;if(((DS()||{}).r||[])[i]!==w)q(`#sheet [data-k=dr][data-i="${i}"][data-v="${w}"]`)[0]?.click()}const nw=Math.random()<er?3:DN[1];if((DS()||{}).n!==nw)q(`#sheet [data-k=dn][data-v="${nw}"]`)[0]?.click();const g=q('#sheet [data-a=kx][data-k=ok]')[0];if(g&&!g.disabled)g.click();document.querySelector('#sheet [data-a=close]')?.click();return true};
  const split35=(S,mode)=>{if(!CASE.splitOn||!CASE.splitOn(S)||S.clues.includes('split')||Math.random()>=(mode==='random'?.08:mode==='naive'?.3:mode==='smart'?.6:.5))return false;document.querySelector('[data-tab=dorm]').click();const o=q('[data-a=sheet][data-s=split]')[0];if(!o)return false;o.click();
    const er=mode==='random'?.5:mode==='naive'?.22:mode==='smart'?.07:.12;for(const [k,A,m,g] of [['sj',CASE.SPJ,6,'j'],['sw',CASE.SPP,4,'p']])A.forEach((t,i)=>{const w=Math.random()<er?1+t%m:t;if(((__game.S.sp||{})[g]||[])[i]!==w)q(`#sheet [data-k=${k}][data-i="${i}"][data-v="${w}"]`)[0]?.click()});const g=q('#sheet [data-a=kx][data-k=ok]')[0];if(g&&!g.disabled)g.click();document.querySelector('#sheet [data-a=close]')?.click();return true};
  const dark32=(S,mode)=>{if(!CASE.darkOn||!CASE.darkOn(S)||S.clues.includes('split2')||CASE.dkHave(S)<5||Math.random()>=(mode==='random'?.08:mode==='naive'?.3:mode==='smart'?.6:.5))return false;document.querySelector('[data-tab=dorm]').click();const o=q('[data-a=sheet][data-s=dark]')[0];if(!o)return false;o.click();
    const er=mode==='random'?.5:mode==='naive'?.25:mode==='smart'?.08:.14;CASE.DOK.forEach((k,i)=>{const w=Math.random()<er?3-k:k;if(((__game.S.dk||{}).v||[])[i]!==w)q(`#sheet [data-k=dk][data-i="${i}"][data-v="${w}"]`)[0]?.click()});const g=q('#sheet [data-a=kx][data-k=ok]')[0];if(g&&!g.disabled)g.click();document.querySelector('#sheet [data-a=close]')?.click();return true};
  // ซีซั่น 3 ตอน 1: แผ่นเทียบเทปผ่านปุ่มจริง วางทีละท่อน พลาดได้ (ฟังรอยต่อมาแล้วพลาดน้อยลง) · random กดมั่วเป็นครั้งคราว
  // s18: แผ่นบทที่อ่านผิด เลือกคำของสายที่ยังไม่ถอด · คนเก่งเทียบบทจริงแล้วพลาดบ้าง คนมั่วจิ้มสุ่ม
  const script18=(S,mode)=>{const K=CASE;if(!K.scOn(S))return false;const A=[1,2,3,4].filter(n=>S.clues.includes(K.SCR[n].clue)&&!S.clues.includes(K.SCR[n].dec));if(!A.length||Math.random()>=(mode==='random'?.08:mode==='naive'?.15:mode==='smart'?.5:.4))return false;
    document.querySelector('[data-tab=dorm]').click();const o=q('[data-a=sheet][data-s=script]')[0];if(!o)return false;o.click();const n=R(A),kx=(k,v)=>{const x=q(`#sheet [data-a=kx][data-k=${k}]`+(v!=null?`[data-v="${v}"]`:''))[0];if(x){x.click();return true}return false};kx('call',n);
    const know=S.clues.includes('howCode'),err=mode==='random'?.9:mode==='naive'?.5:(mode==='smart'?.15:.25)+(know?0:.2),W=Object.keys(K.SCR[n].w),D=Object.keys(K.SCR[n].d),have=Object.keys(((S.sc||{}).pick||{})[n]||{});have.forEach(v=>kx('w',v));
    const bad=Math.random()<err;(bad?[...W.slice(1),R(D)]:W).forEach(v=>kx('w',v));kx('ok');document.querySelector('#sheet [data-a=close]')?.click();return true};
  // s29: สลับสามคน ส่งข่าวเจ้าของสมุดเป็นกลุ่ม และโต๊ะสามสาย · คนเก่งผลัดคนครบทุกชั่วโมงบ่อยกว่า และส่งกลุ่มที่พร้อมก่อนหมดเขต คนมั่วจิ้มสุ่ม
  const kx29=(k,v,sh)=>{const b=[...document.querySelectorAll((sh?'#sheet ':'')+`[data-a=kx][data-k=${k}]`)].find(b=>v==null||b.dataset.v===v);if(!b||b.disabled)return false;b.click();return true};
  const sw29=w=>{document.querySelector('[data-tab=dorm]').click();return CASE.me(__game.S)!==w&&kx29('sw',w)};
  const list29=(S,mode)=>{const K=CASE,A=K.GR.filter(g=>{const w=K.gWhy(S,g);return !w||/^ต้องให้/.test(w)});if(!A.length||Math.random()>=(mode==='random'?.12:mode==='naive'?.3:mode==='smart'?.75:.5))return false;
    const late=A.filter(g=>g.to!=null&&g.to-(S.hr||0)<9),g=R(late.length&&mode!=='random'?late:A);if(K.me(S)!==g.w){if(mode==='random')return false;sw29(g.w)}
    document.querySelector('[data-tab=dorm]').click();const o=document.querySelector('[data-a=sheet][data-s=list]');if(!o)return false;o.click();const h=S.hr;kx29('go',g.id,1);document.querySelector('#sheet [data-a=close]')?.click();return __game.S.hr!==h||__game.S.phase!=='play'};
  const three29=(S,mode)=>{const K=CASE,cl=c=>S.clues.includes(c);if(!K.threeOn(S))return false;const ops=[];if(!cl('sameRoom')&&K.canA(S))ops.push('A');if(!cl('chain')&&K.canB(S))ops.push('B');if(!cl('plain')&&K.canC(S))ops.push('C');if(!ops.length||Math.random()>=(mode==='random'?.1:mode==='naive'?.2:mode==='smart'?.55:.45))return false;
    const op=ops[0],hit=mode==='random'?0:mode==='naive'?.35:mode==='smart'?.7:.6,g=()=>__game.S.th||{};document.querySelector('[data-tab=dorm]').click();const o=document.querySelector('[data-a=sheet][data-s=three]');if(!o)return false;o.click();
    if(op==='A'){const ok=K.TRT.filter(x=>x[2]).map(x=>x[0]),no=K.TRT.filter(x=>!x[2]).map(x=>x[0]),want=Math.random()<hit?ok:[R(ok),R(no)];Object.keys(g().a||{}).forEach(k=>{if(!want.includes(k))kx29('a',k,1)});want.forEach(k=>{if(!(g().a||{})[k])kx29('a',k,1)});kx29('chkA',null,1)}
    else if(op==='B'){const v=K.DOOR.map(x=>x[3]);if(Math.random()>=hit){const i=Math.random()*4|0;[v[i],v[i+1]]=[v[i+1],v[i]]}K.DOOR.forEach((d,i)=>{if((g().b||{})[d[0]]===v[i])return;if(g().s!==d[0])kx29('d',d[0],1);kx29('v',v[i],1)});kx29('chkB',null,1)}
    else{const ok=K.MSG.filter(x=>x[2]).map(x=>x[0]),no=K.MSG.filter(x=>!x[2]).map(x=>x[0]),want=[...ok];if(Math.random()>=hit)want[Math.random()*4|0]=R(no);Object.keys(g().c||{}).forEach(k=>{if(!want.includes(k))kx29('m',k,1)});want.forEach(k=>{if(!(g().c||{})[k])kx29('m',k,1)});kx29('chkC',null,1)}
    document.querySelector('#sheet [data-a=close]')?.click();return true};
  // s28: โต๊ะหน้าร้าน สามส่วน · คนเก่งคิดเลขถูกบ่อยกว่า คนมั่วจิ้มสุ่ม
  const count28=(S,mode)=>{const K=CASE,cl=c=>S.clues.includes(c);if(!K.countOn(S))return false;const ops=[];if(!cl('lastBar')&&K.canM(S))ops.push('M');if(!cl('inBooks')&&K.canH(S))ops.push('H');if(!cl('custody')&&K.canC(S))ops.push('C');if(!ops.length||Math.random()>=(mode==='random'?.1:mode==='naive'?.2:mode==='smart'?.55:.45))return false;
    const op=ops[0],hit=mode==='random'?0:mode==='naive'?.35:mode==='smart'?.7:.6,rnd=a=>a[Math.random()*a.length|0];
    document.querySelector('[data-tab=dorm]').click();const o=document.querySelector('[data-a=sheet][data-s=count]');if(!o)return false;o.click();
    const kx=(k,v)=>{const b=[...document.querySelectorAll(`#sheet [data-a=kx][data-k=${k}]`)].find(b=>v==null||b.dataset.v===v);if(!b||b.disabled)return false;b.click();return true},gt=()=>__game.S.gt||{};
    if(op==='M'){K.MELT.forEach(([k,,,w])=>{if(k in (gt().m||{})&&Math.random()<.8)return;if(gt().s!==k)kx('r',k);kx('w',Math.random()<.25+hit?w:rnd(K.SLP))});K.MELT.forEach(([k,,,w])=>{if(!(k in (gt().m||{}))){if(gt().s!==k)kx('r',k);kx('w',w)}});kx('chkM')}
    else if(op==='H'){kx('h',Math.random()<hit?'book':rnd(K.HID)[0]);kx('chkH')}
    else{const have=K.CDS.filter(c=>cl(c[0]));K.LNK.forEach(([k,,c])=>{if(gt().k!==k)kx('l',k);kx('c',Math.random()<.2+hit?c:rnd(have)[0])});K.LNK.forEach(([k,,c])=>{if(!(gt().c||{})[k]){if(gt().k!==k)kx('l',k);kx('c',c)}});kx('chkC')}
    document.querySelector('#sheet [data-a=close]')?.click();return true};
  // s27: โต๊ะหิน สามส่วน · คนเก่งอ่านถูกบ่อยกว่า ผิดแล้วลองข้ออื่น คนมั่วจิ้มสุ่ม
  const paper27=(S,mode)=>{const K=CASE,cl=c=>S.clues.includes(c);if(!K.paperOn(S))return false;const ops=[];if(!cl('signFirst')&&K.canA(S))ops.push('A');if(cl('tape40')&&!cl('twoTrail')&&K.canB(S))ops.push('B');if(!cl('noAsk')&&K.canC(S))ops.push('C');if(!ops.length||Math.random()>=(mode==='random'?.1:mode==='naive'?.2:mode==='smart'?.55:.45))return false;
    const op=ops[0],hit=mode==='random'?0:mode==='naive'?.35:mode==='smart'?.7:.6,rnd=a=>a[Math.random()*a.length|0];
    document.querySelector('[data-tab=dorm]').click();const o=document.querySelector('[data-a=sheet][data-s=paper]');if(!o)return false;o.click();
    const kx=(k,v)=>{const b=[...document.querySelectorAll(`#sheet [data-a=kx][data-k=${k}]`)].find(b=>v==null||b.dataset.v===v);if(!b||b.disabled)return false;b.click();return true};
    if(op==='A'){K.SHT.forEach(x=>{if((S.pp.ok||[]).includes(x.id))return;kx('a',x.id+'.'+(Math.random()<hit?x.ok:rnd(x.o)[0]))});kx('chkA')}
    else if(op==='B'){K.SDS.forEach(([k,,,w])=>{const v=Math.random()<.25+hit*.9?w:rnd(K.WHO)[0];if((__game.S.pp||{}).s!==k)kx('s',k);kx('w',v)});kx('chkB')}
    else{kx('q',Math.random()<hit?'q5':rnd(K.QS)[0]);kx('chkC')}
    document.querySelector('#sheet [data-a=close]')?.click();return true};
  // s26: ห้องที่อยู่หลังเสียง เลือกห้องหนึ่งในยี่สิบ แล้วเลือกคนกับของที่พิสูจน์ · คนเก่งขีดห้องออกก่อน คนมั่วจิ้มสุ่ม
  const sound26=(S,mode)=>{const K=CASE,cl=c=>S.clues.includes(c);if(!K.soundOn(S)||K.one(S))return false;const g=S.ln||{},run=cl('roomFour');if(run&&!K.VOK.some(cl)&&mode!=='random')return false;if(Math.random()>=(mode==='random'?.08:mode==='naive'?.15:mode==='smart'?.5:.4))return false;
    document.querySelector('[data-tab=dorm]').click();const o=document.querySelector('[data-a=sheet][data-s=sound]');if(!o)return false;o.click();
    const x=(k,v)=>{const b=[...document.querySelectorAll('#sheet [data-a=kx][data-k='+k+']')].find(b=>!b.disabled&&(v==null||b.dataset.v===String(v)));if(!b)return 0;b.click();return 1},wr=Math.random()<(mode==='random'?.95:mode==='naive'?.6:mode==='smart'?(run?.3:.4):(run?.35:.45));
    if(!run){const left=K.ROOMS.filter(r=>r!==404&&!(g.x||[]).includes(r)&&(mode==='random'||K.SND.filter(([c])=>cl(c)).filter(([c])=>K.HEAR[c](r)).length>=2));x('room',wr&&left.length?R(left):404);x('run')}
    else{x('w',wr?R(K.WHO)[0]:'tas');x('c',wr?R(K.VEV.filter(cl)):K.VOK.find(cl));x('ok')}
    document.querySelector('#sheet [data-a=close]')?.click();return true};
  // s25: คืนนี้ในรูป เรียงแปดใบ แยกประกาศ แล้ววงคนที่หายไป · คนเก่งนับของในรูปก่อน คนมั่วจิ้มสุ่ม
  const party25=(S,mode)=>{const K=CASE,cl=c=>S.clues.includes(c);if(!K.partyOn(S)||K.one(S))return false;const g=S.ph||{};if(!g.run&&!K.PHS.every(q=>cl(q.src)))return false;if(g.run&&!cl('deadVoice')&&!K.AOK.some(cl)&&mode!=='random')return false;if(cl('deadVoice')&&!K.GOK.some(cl)&&mode!=='random')return false;if(Math.random()>=(mode==='random'?.08:mode==='naive'?.15:mode==='smart'?.5:.4))return false;
    document.querySelector('[data-tab=dorm]').click();const o=document.querySelector('[data-a=sheet][data-s=party]');if(!o)return false;o.click();
    const x=(k,v)=>{const b=[...document.querySelectorAll('#sheet [data-a=kx][data-k='+k+']')].find(b=>!b.disabled&&(v==null||b.dataset.v===String(v)));if(!b)return 0;b.click();return 1},wr=Math.random()<(mode==='random'?.9:mode==='naive'?.5:mode==='smart'?(g.run?.2:.35):(g.run?.3:.45))// แปดใบกับน้ำแข็งที่เติมกลับ พลาดง่ายกว่าแผ่นของตอนอื่น
    ;
    if(!g.run){const w=K.PHS.map(q=>q.id);if(wr){const i=Math.random()*7|0;[w[i],w[i+1]]=[w[i+1],w[i]]}((__game.S.ph||{}).o||[]).slice().forEach(q=>{x('see',q);x('rm',q)});w.forEach(q=>{x('see',q);x('add',q)});x('run')}
    else if(!cl('deadVoice')){x('a',wr?R(K.ANN)[0]:'a41');x('c',wr?R(K.AEV.filter(cl)):K.AOK.find(cl));x('voice')}
    else{x('w',wr?R(K.PPL)[0]:'nuay');x('c',wr?R(K.GEV.filter(cl)):K.GOK.find(cl));x('ok')}
    document.querySelector('#sheet [data-a=close]')?.click();return true};
  // s24: แผ่นแสง เลือกคนในแสงหกช่วงตามคำเล่า แล้วเลือกคนถือกับของที่พิสูจน์ · คนเก่งอ่านคำเล่าก่อน คนมั่วจิ้มสุ่ม
  const light24=(S,mode)=>{const K=CASE,cl=c=>S.clues.includes(c);if(!K.lightOn(S)||K.one(S))return false;const g=S.lt||{};if(K.LS.some(x=>!cl(x[0])))return false;if(g.run&&!cl('lampOil')&&mode!=='random')return false;if(Math.random()>=(mode==='random'?.08:mode==='naive'?.15:mode==='smart'?.5:.4))return false;
    document.querySelector('[data-tab=dorm]').click();const o=document.querySelector('[data-a=sheet][data-s=light]');if(!o)return false;o.click();
    const x=(k,v)=>{const b=[...document.querySelectorAll('#sheet [data-a=kx][data-k='+k+']')].find(b=>!b.disabled&&(v==null||b.dataset.v===String(v)));if(!b)return 0;b.click();return 1},wr=Math.random()<(mode==='random'?.9:mode==='naive'?.5:mode==='smart'?.2:.3);
    if(!g.run){const bad=wr?R(K.LS)[0]:'';for(const [c,,,w] of K.LS){x('sc',c);const want=c===bad?[R(K.PPL)[0]]:w,have=((__game.S.lt||{}).m||{})[c]||[];K.PPL.forEach(q=>{if(want.includes(q[0])!==have.includes(q[0]))x('pp',q[0])})}x('run')}
    else{x('w',wr?R(['klin','loet','wasan','joi']):'joi');x('c',wr?R(K.EVL.filter(cl)):'lampOil');x('ok')}
    document.querySelector('#sheet [data-a=close]')?.click();return true};
  // s23: แผ่นวัดตึก ลบความยาว ตั้งลิ้น แล้วบอกว่าใครรู้ · คนเก่งคิดทางควันก่อนหมุน คนมั่วจิ้มสุ่ม
  const wall23=(S,mode)=>{const K=CASE,cl=c=>S.clues.includes(c);if(!K.wallOn(S)||cl('smokeRoad'))return false;const g=S.wl||{},gap=cl('gap12');
    if(!gap&&!(cl('outLen')&&(cl('inSum')||cl('planSale'))))return false;if(gap&&(!cl('damper')||!g.run&&K.FACT.some(f=>!cl(f[2]))||g.run&&!cl('callBill')&&mode!=='random'))return false;if(Math.random()>=(mode==='random'?.08:mode==='naive'?.15:mode==='smart'?.5:.4))return false;
    document.querySelector('[data-tab=dorm]').click();const o=document.querySelector('[data-a=sheet][data-s=wall]');if(!o)return false;o.click();
    const x=(k,v)=>{const b=[...document.querySelectorAll('#sheet [data-a=kx][data-k='+k+']')].filter(b=>!b.disabled&&(v==null||b.dataset.v===String(v)));if(!b.length)return 0;b[v==null?Math.random()*b.length|0:0].click();return 1};
    const wr=Math.random()<(mode==='random'?.85:mode==='naive'?.45:mode==='smart'?.15:.25);
    if(!gap){['a','b'].forEach(k=>{const v=(S.wl||{})[k];if(v)x('num',v)});x('num','outLen');x('num',cl('inSum')?'inSum':'planSale');if(typeof (S.wl||{}).gap==='number')x('gap',S.wl.gap);x('gap',wr?[0,2,3][Math.random()*3|0]:1);x('cut')}
    else if(!g.run){const want={out:0,old:1,kit:0,lin:0,ward:0};if(wr)want[R(['kit','lin','ward','out','old'])]^=1;for(const k in want){const v=(__game.S.wl||{}).v||{out:1,old:0,lin:1,ward:1,kit:1};if(+!!v[k]!==want[k])x('val',k)}x('run')}
    else{const pk=(k,v)=>{if((__game.S.wl||{})[k==='w'?'w':'c']!==v)x(k,v)};pk('w',wr?R(['theem','joi','loet','darani']):'darani');pk('c',wr?R(K.EVW.filter(cl)):'callBill');x('ok')}
    document.querySelector('#sheet [data-a=close]')?.click();return true};
  // s22: แผ่นสามเรื่อง เลือกแถว เลือกคนเล่า วางของ แล้วเติมคนตรงกลาง
  const trio22=(S,mode)=>{const K=CASE;if(!K.trioOn(S)||S.clues.includes('alone'))return false;const g=S.tr||{},put=g.put||{},left=K.ROWS.filter(r=>!put[r[0]]),cl=w=>S.flags['st_'+w]==='ok',all=K.WHO.every(cl),fit=left.map(r=>[r,(r[3]==='none'?all:cl(r[3]))?r[4].filter(c=>S.clues.includes(c)):[]]).filter(x=>x[1].length);
    const err=mode==='random'?.85:mode==='naive'?.4:mode==='smart'?.12:.2;if(left.length?!fit.length:mode!=='random'&&!['deskLoan','filmHall','filmDesk'].some(c=>S.clues.includes(c)))return false;if(Math.random()>=(mode==='random'?.08:mode==='naive'?.15:mode==='smart'?.5:.4))return false;
    const x=(k,v)=>{const b=[...document.querySelectorAll('#sheet [data-a=kx][data-k='+k+']')].filter(b=>!b.disabled&&(v==null||b.dataset.v===v));if(!b.length)return 0;b[v==null?Math.random()*b.length|0:0].click();return 1};
    document.querySelector('[data-tab=dorm]').click();const o=document.querySelector('[data-a=sheet][data-s=trio]');if(!o)return false;o.click();const wr=Math.random()<err;
    if(left.length){const [r,ev]=R(fit);x('row',r[0]);x('w',wr?null:r[3]);x('c',wr?null:R(ev));x('put')}else{x('aw',wr?null:'wasan');x('ac',wr?null:['deskLoan','filmHall','filmDesk'].find(c=>S.clues.includes(c)));x('ok')}
    document.querySelector('#sheet [data-a=close]')?.click();return true};
  // s21: แผ่นสองยุค วางของจริงบนประโยคที่เล่า แล้วเติมช่องว่างหกชั่วโมง · คนเก่งอ่านก่อนวาง คนมั่วจิ้มสุ่ม
  const eras21=(S,mode)=>{const K=CASE;if(!K.eraOn(S)||S.clues.includes('sixHours'))return false;const g=S.er||{},put=g.put||{},n=Object.keys(put).length,vis=K.STM.filter(x=>S.flags[x[1]]&&!put[x[0]]),fit=vis.map(x=>[x[0],x[4].filter(c=>S.clues.includes(c))]).filter(x=>x[1].length),dry=['gateBook','waterMark'].filter(c=>S.clues.includes(c));
    const err=mode==='random'?.85:mode==='naive'?.4:mode==='smart'?.12:.2;if(n<4&&!(fit.length||vis.length&&Math.random()<err*.3))return false;if(n>=4&&(!S.clues.includes('watch612')||!dry.length&&mode!=='random'))return false;if(Math.random()>=(mode==='random'?.08:mode==='naive'?.15:mode==='smart'?.5:.4))return false;
    document.querySelector('[data-tab=dorm]').click();const o=q('[data-a=sheet][data-s=eras]')[0];if(!o)return false;o.click();const kx=(k,v)=>{const x=q(`#sheet [data-a=kx][data-k=${k}]`+(v!=null?`[data-v="${v}"]`:''))[0];if(x&&!x.disabled){x.click();return true}return false};
    if(n<4){const bad=Math.random()<err||!fit.length;if(bad){const c=q('#sheet [data-k=c]');if(c.length){R(c).click();const z=q('#sheet [data-k=cell]').filter(b=>!b.disabled);if(z.length)R(z).click()}}else{const f=R(fit);kx('c',R(f[1]));kx('cell',f[0])}}
    else{const bad=Math.random()<err;kx('m',bad?R(['wait','sleep','trap']):'before');const d=q('#sheet [data-k=d]');if(bad||!dry.length)d.length&&R(d).click();else kx('d',R(dry));kx('ok')}
    document.querySelector('#sheet [data-a=close]')?.click();return true};
  // s20: แผ่นหกบรรทัด วางบันทึกสายที่คลุมช่วงเวลา แล้วเขียนชื่อเจ้าของช่องขวา · คนเก่งเทียบเวลาก่อนวาง คนมั่วจิ้มสุ่ม
  const hold20=(S,mode)=>{const K=CASE;if(!K.holdOn(S)||S.clues.includes('sixTimes'))return false;const L=K.LOGS,g=S.al||{},put=g.put||{},used=Object.values(put),good=K.ROWS.map(r=>r[3]),n=Object.keys(put).length,have=Object.keys(L).filter(c=>S.clues.includes(c)&&!used.includes(c)),fit=have.filter(c=>good.includes(c)),ok=['stickyNote','momForty'].filter(c=>S.clues.includes(c)),PU=['stickyNote','momForty','newsForty','fakeRec','imjaiBook'].filter(c=>S.clues.includes(c));
    const err=mode==='random'?.85:mode==='naive'?.4:mode==='smart'?.12:.2;if(n<6&&!(fit.length||have.length&&Math.random()<err))return false;if(n>=6&&!PU.length)return false;if(Math.random()>=(mode==='random'?.08:mode==='naive'?.15:mode==='smart'?.5:.4))return false;
    document.querySelector('[data-tab=dorm]').click();const o=q('[data-a=sheet][data-s=hold]')[0];if(!o)return false;o.click();const kx=(k,v)=>{const x=q(`#sheet [data-a=kx][data-k=${k}]`+(v!=null?`[data-v="${v}"]`:''))[0];if(x){x.click();return true}return false};
    if(n<6){const bad=Math.random()<err||!fit.length,c=bad?R(have):R(fit);kx('c',c);if(bad)R(q('#sheet [data-k=cell]')).click();else kx('cell',good.indexOf(c))}
    else{const bad=Math.random()<err;if(!ok.length&&!bad&&mode!=='random'){document.querySelector('#sheet [data-a=close]')?.click();return false}kx('w',bad?R(['hair','nurse','nik']):'ampai');kx('p',bad||!ok.length?R(PU):R(ok));kx('ok')}
    document.querySelector('#sheet [data-a=close]')?.click();return true};
  // s19: ตารางของจ่าแทน วางของที่บอกว่าใครอยู่ไหนลงช่อง แล้วหาชื่อที่ไม่อยู่ในตาราง · คนเก่งพลาดน้อย คนมั่วจิ้มสุ่ม
  const grid19=(S,mode)=>{const K=CASE;if(!K.grOn(S)||S.clues.includes('onlyOne'))return false;const A=K.ALI,g=S.gr||{},out=g.out||{},todo=Object.keys(A).filter(c=>S.clues.includes(c)&&!out[A[c][0]]),n=Object.keys(out).length,PUT=['shoeKham','shoeKaem','shoeTom','plateB','wakeEarly','dutySign','caseCold'].filter(c=>S.clues.includes(c));
    if(!todo.length&&!(n>=5&&PUT.length))return false;if(Math.random()>=(mode==='random'?.08:mode==='naive'?.15:mode==='smart'?.5:.4))return false;
    document.querySelector('[data-tab=dorm]').click();const o=q('[data-a=sheet][data-s=grid]')[0];if(!o)return false;o.click();const kx=(k,v)=>{const x=q(`#sheet [data-a=kx][data-k=${k}]`+(v!=null?`[data-v="${v}"]`:''))[0];if(x){x.click();return true}return false},err=mode==='random'?.85:mode==='naive'?.4:mode==='smart'?.12:.2;
    if(todo.length){const c=R(todo);kx('c',c);if(Math.random()<err)R(q('#sheet [data-k=cell]')).click();else kx('cell',A[c].join('.'))}
    else{const sh=S.clues.includes('shoeHere'),good=PUT.filter(c=>['plateB','wakeEarly'].includes(c)||sh&&/^shoe/.test(c)),bad=Math.random()<err;if(!good.length&&mode!=='random'&&Math.random()<.8){document.querySelector('#sheet [data-a=close]')?.click();return false}kx('w',bad?R(['sajee','phat','resc','thaen']):'thaen');kx('p',good.length&&!bad?R(good):R(PUT));kx('ok')}
    document.querySelector('#sheet [data-a=close]')?.click();return true};
  const tape17=(S,mode)=>{if(!CASE.tapeOn||!CASE.tapeOn(S)||(S.tp||{}).done)return false;if(Math.random()>=(mode==='random'?.08:mode==='naive'?.12:mode==='smart'?.45:.35))return false;
    document.querySelector('[data-tab=dorm]').click();const o=q('[data-a=sheet][data-s=tape]')[0];if(!o)return false;o.click();const A={p1:'l1',p2:'l3',p3:'l5',p4:'l6',p5:'l8'},h0=S.hr,kx=(k,v)=>{const x=q(`#sheet [data-a=kx][data-k=${k}]`+(v?`[data-v="${v}"]`:''))[0];if(x){x.click();return true}return false};
    const err=mode==='random'?.8:mode==='naive'?.45:mode==='smart'?.15:.25;
    for(let i=0;i<6;i++){if(__game.S.hr!==h0||(__game.S.tp||{}).done||__game.S.phase!=='play')break;if(!q('#sheet [data-a=kx]').length){document.querySelector('[data-tab=dorm]').click();q('[data-a=sheet][data-s=tape]')[0]?.click()}
      if(kx('close'))break;const ps=q('#sheet [data-k=piece]');if(!ps.length)break;const p=ps[0].dataset.v;ps[0].click();const ls=q('#sheet [data-k=ln]');if(!ls.length)break;
      if(Math.random()<err||!kx('ln',A[p]))R(q('#sheet [data-k=ln]')).click();kx('put')}
    q('#sheet button[data-a=close]')[0]?.click();return __game.S.hr!==h0||(__game.S.tp||{}).done};
  // ตอนที่ 16: สมุดเวรผ่านปุ่มจริง · คิดแบบผู้เล่นที่อ่านแฟ้ม: ลงเล่มเมื่อถือของของเล่มนั้น เลือกประโยคพลาดได้ (smart น้อย hint มากกว่าหน่อย naive เกือบครึ่งและเปิดไม่บ่อย) เลือกชิ้นผิดก็ได้ · random กดปุ่มมั่ว
  let at16='';const EV16={b1:'pf1',b2:'pf2',b3:'pf3',b4:'pf4',b5:'pf5',b6:'speechFull'},PAGE16=['pf1','pf2','pf3','pf4','pf5','speechFull','dose64','seatA1','bdayCard','list214'];
  const book16=(S,mode)=>{const sb=()=>{document.querySelector('[data-tab=dorm]').click();const x=q('[data-a=sheet][data-s=early]')[0];if(x)x.click();return !!x},close=()=>q('#sheet button[data-a=close]')[0]?.click(),
      kx=(k,v)=>{const x=q(`#sheet [data-a=kx][data-k=${k}]`+(v?`[data-v="${v}"]`:''))[0];if(x){x.click();return true}return false};
    const cc=()=>__game.S.cc||{v:{}};if(cc().done||!S.clues.includes('books5'))return false;
    if(mode==='random'){if(Math.random()>=.06||!sb())return false;const s0=__game.S.slot;for(let i=0;i<14;i++){const o=q('#sheet [data-a=kx]');if(!o.length||__game.S.slot!==s0)break;R(o).click()}close();return __game.S.slot!==s0}
    const k=S.day+':'+S.slot;if(at16===k)return false;if(mode==='naive'&&Math.random()>=.2){at16=k;return false}
    const has=c=>__game.S.clues.includes(c),err=mode==='smart'?.1:mode==='hint'?.15:.45;
    for(const id in EV16){if(cc().v[id]||!has(EV16[id])||(id==='b6'&&!has('thamPages')))continue;
      const q0=Math.random()<err?R(['y','z']):'x',ev=Math.random()<err/3?R(PAGE16.filter(x=>has(x))):EV16[id];
      if(!sb())return false;kx('book',id);kx('q',q0);kx('ev',ev);const s0=__game.S.slot;const sent=kx('put');close();if(!sent)continue;
      if(!cc().v[id]){at16=__game.S.day+':'+__game.S.slot;return __game.S.slot!==s0}return true}
    at16=k;return false};
  const out=[],HASRE=Object.values(CASE.C).some(c=>c.re),S5=CASE.id==='s5'&&!!CASE.stocks,S6=CASE.id==='s6',S7=CASE.id==='s7',S8=CASE.id==='s8',S9=CASE.id==='s9',S10=CASE.id==='s10',S12=CASE.id==='s12',S13=CASE.id==='s13',S14=CASE.id==='s14',S15=CASE.id==='s15',S16=CASE.id==='s16',S17=CASE.id==='s17',S18=CASE.id==='s18',S19=CASE.id==='s19',S20=CASE.id==='s20',S21=CASE.id==='s21',S22=CASE.id==='s22',S23=CASE.id==='s23',S24=CASE.id==='s24',S25=CASE.id==='s25',S26=CASE.id==='s26',S27=CASE.id==='s27',S28=CASE.id==='s28',S29=CASE.id==='s29',S30=CASE.id==='s30'||CASE.id==='s31'||CASE.id==='s32'||CASE.id==='s33'||CASE.id==='s34'||CASE.id==='s35'||CASE.id==='s36'||CASE.id==='s37'||['s38','s39','s40','s41','s42'].includes(CASE.id),S38=['s38','s39','s40','s41','s42'].includes(CASE.id),S37=CASE.id==='s37',S36=CASE.id==='s36',S35=CASE.id==='s35',S34=CASE.id==='s34',S33=CASE.id==='s33',S32=CASE.id==='s32',S31=CASE.id==='s31';
  // ตอนที่ 12: แผ่นคำสัญญาผ่านปุ่มจริง · smart/hint คิดแบบผู้เล่นที่อ่านแฟ้ม: เห็นบนแผ่นว่าใครรอใคร เดาท่อนจากว่าคนนั้นเกี่ยวกับเรื่องอะไร (เดาผิดได้)
  // เลือกหลักฐานจากกองที่ “ดูเกี่ยวกับท่อนนั้น” (มีของที่ใช้ไม่ได้ปนอยู่) เดาวิธีพูดจากนิสัยคน แล้วอ่านคำบอกเหตุเมื่อผิดเพื่อตัดทางเลือกในเกมนั้น ไม่อ่านเฉลยจาก case12
  // เหลือโอกาสผิดครั้งเดียวก่อนรุ่นเงียบจะลังเล (ถามแค่สามในสิบครั้ง) · random เปิดแผ่นแล้วกดปุ่มมั่ว · naive ไม่เปิด
  const P12={mild:['s1','s1','s1','s2'],ohm:['s2','s2','s1'],tarn:['s3','s3','s1'],keng:['s4','s4','s2'],phu:['s4','s4','s2','s1']},
    W12={mild:['safe','safe','truth'],ohm:['truth','safe','friend'],tarn:['safe','safe','friend'],keng:['friend','friend','safe'],phu:['truth','truth','friend']},
    E12={s1:['whistle','candleWax','blindfold','wetRope','banOrder'],s2:['shareReg','ohmFake','wetRope','candleWax','groupPhoto'],s3:['tally','gateDown','ployGone','gateUp','phoneBox','groupPhoto'],s4:['phoneBack','stepApp','stepBlood','shoe','shoeKnot','phuTold','dogTrail']};
  let no12={},at12='';
  const pact12=(S,mode)=>{const sb=()=>{document.querySelector('[data-tab=dorm]').click();const x=q('[data-a=sheet][data-s=pact]')[0];if(x)x.click();return !!x},close=()=>q('#sheet button[data-a=close]')[0]?.click(),
      kx=(k,v)=>{const x=q(`#sheet [data-a=kx][data-k=${k}]`+(v?`[data-v="${v}"]`:''))[0];if(x){x.click();return true}return false};
    if(mode==='random'){if(Math.random()>=.06||!sb())return false;const s0=__game.S.slot;for(let i=0;i<14;i++){const o=q('#sheet [data-a=kx]');if(!o.length||__game.S.slot!==s0)break;R(o).click()}close();return true}
    const k=S.day+':'+S.slot;if(at12===k||!sb())return false;
    const open=q('#sheet button.pwho').map(b=>b.dataset.v).filter(w=>!/รอให้/.test(q(`#sheet button.pwho[data-v=${w}]`)[0].textContent));
    const left=3-(((S.cc||{}).miss||0)%3);
    for(const w of open){const no=no12[w]||(no12[w]={p:{},e:{},h:{},yes:{}});
      const pool=a=>{const f=a.filter(x=>!no[a===P12[w]?'p':'h'][x]);return f.length?f:a};
      const part=no.yes.p||R(pool(P12[w])),ev=no.yes.e&&S.clues.includes(no.yes.e)?no.yes.e:R(E12[part].filter(c=>S.clues.includes(c)&&!no.e[part+c])),way=R(pool(W12[w]));
      if(!ev||(left===1&&Math.random()<.7))continue;
      kx('who',w);kx('part',part);kx('ev',ev);kx('way',way);if(!kx('ask'))continue;
      const z=__game.S,t=(z.last&&z.last.text)||'';
      if(!(z.cc.p[w])){if(/ท่อนนี้เขาไม่ได้ถือ/.test(t))no.p[part]=1;else if(/ของชิ้นนี้ไม่ขัด/.test(t)){no.yes.p=part;no.e[part+ev]=1}else if(/พูดแบบนี้เขาปิดปาก/.test(t)){no.yes.p=part;no.yes.e=ev;no.h[way]=1}at12=k}
      close();return true}
    at12=k;close();return false};
  // ตอนที่ 14: แผ่นสองนาฬิกาผ่านปุ่มจริง · คิดแบบผู้เล่นที่อ่านป้ายเวลา: หาคู่ที่เป็นเสียงเดียวกัน แล้ววางบันทึกของคนนั้น เลือกผิดได้บ้าง (smart น้อยกว่า naive) ผิดแล้วไม่เลือกชิ้นเดิมอีก
  // smart/hint เปิดเกือบทุกครั้งที่มีอะไรให้ทำ naive เปิดบ้าง random กดปุ่มในแผ่นมั่ว
  let no14={},at14=-1;const REC14={mok:['vendMok','gateMok'],wee:['camWee'],tin:['liveTin','annClip'],bua:['seatBua'],chet:['callChet','liftLog'],fang:['chatFang','fangMsg'],darin:['none','slip32']};
  const clock14=(S,mode)=>{const sb=()=>{document.querySelector('[data-tab=dorm]').click();const x=q('[data-a=sheet][data-s=clocks]')[0];if(x)x.click();return !!x},close=()=>q('#sheet button[data-a=close]')[0]?.click(),
      kx=(k,v)=>{const x=q(`#sheet [data-a=kx][data-k=${k}]`+(v?`[data-v="${v}"]`:''))[0];if(x){x.click();return true}return false};
    const cc=()=>__game.S.cc||{put:{},off:0,done:0};if(cc().done)return false;
    if(mode==='random'){if(Math.random()>=.06||!sb())return false;const h0=__game.S.hr;for(let i=0;i<14;i++){const o=q('#sheet [data-a=kx]');if(!o.length||__game.S.hr!==h0)break;R(o).click()}close();return __game.S.hr!==h0}
    if(mode==='naive'&&(at14===S.day||Math.random()>=.15))return false;at14=S.day;
    const has=c=>__game.S.clues.includes(c),err=mode==='smart'?.1:mode==='hint'?.15:.45;
    if(!cc().off){const good=has('annClip')?['annClip','annLine']:has('liveTin')&&has('shutLog')?['liveTin','shutLog']:null;const TIME=['slip32','annClip','shutLog','liveTin','fangMsg','chatFang','vendMok','gateMok','camWee','seatBua','callChet','liftLog'].filter(has);
      if(TIME.length<2)return false;let pr=good;if(Math.random()<err){const a=R(TIME),b=R(TIME.filter(x=>x!==a));const k=[a,b].sort().join();if(!no14[k]){no14[k]=1;pr=[a,b]}}
      if(!pr||!sb())return false;for(const x of (cc().sel||{}).pair||[])kx('pair',x);for(const x of pr)kx('pair',x);const h0=__game.S.hr;kx('match');close();return !!cc().off||__game.S.hr!==h0}
    for(const w in REC14){if(cc().put[w])continue;if(w==='darin'&&Object.keys(cc().put).length<4)continue;const right=REC14[w][0];if(right!=='none'&&!has(right))continue;
      const wrong=REC14[w].slice(1).filter(x=>has(x)&&!no14[w+x]);let v=right;if(wrong.length&&Math.random()<err)v=R(wrong);
      if(!sb())return false;kx('who',w);kx('rec',v);const h0=__game.S.hr;kx('put');close();if(v!==right)no14[w+v]=1;return !!cc().put[w]||__game.S.hr!==h0}
    return false};
  // ตอนที่ 13: แผ่นคนที่สิบสองผ่านปุ่มจริง · คิดแบบผู้เล่นที่อ่านแฟ้ม: ขีดชื่อเมื่อถือของที่เอ่ยถึงคนนั้น (ชื่ออยู่บนหัวหลักฐาน) และบรรทัดบนบัตรมีข้อความแล้ว
  // เลือกข้อผิดได้บ้าง (อาจารย์ชัยพลาดบ่อยสุดเพราะต้องโยงสะโพกเหล็กกับแผลเก่า) พลาดแล้วไม่เลือกข้อเดิมอีก · ตั้งชื่อจากของที่ “รู้สึกว่าพูดถึงตัวคน” บรรทัดละชิ้น
  // ของตรงๆ (นิ้วก้อย ไส้ติ่ง อายุบนบัตร) นึกออกเกือบทุกคน ของที่ต้องตีความ (กระจกติดต่ำ ของคนถนัดซ้าย) นึกออกไม่บ่อย และมีคนหลงหยิบเรื่องลา/โอนเงินปนมา
  // เหลือโอกาสผิดครั้งเดียวก่อนล็อกจะลังเล · smart > hint > naive (naive เปิดแผ่นไม่บ่อย เดาข้อผิดบ่อยกว่า) · random กดปุ่มมั่ว
  let know13={},no13={},at13='',idn={ok:0,no:0};
  const WHO13={boonma:['alive',['boonAlive','heCalled']],chai:['scar',['chaiHip']],sit:['age',['sitAge']],porn:['tall',['pornTall']],dang:['date',['dangDate']]},
    ROW13={tall:'bodyTall',age:'bodyAge',scar:'bodyScar',hand:'bodyFinger',watch:'bodyWatch',date:'arrive'},
    FIT13={mirrorLow:'tall',terdAge:'age',appendix:'scar',pinky:'hand',watchR:'watch',leftDesk:'watch',lastSeen:'date'},
    SEE13={pinky:.95,appendix:.95,terdAge:.95,watchR:.85,lastSeen:.7,mirrorLow:.45,leftDesk:.3,sticker:.08,transfer:.05,resign:.05,oldPhone:.05,rumor:.04},
    ERR13={boonma:.04,chai:.3,sit:.08,porn:.08,dang:.08};
  const pact13=(S,mode)=>{const sb=()=>{document.querySelector('[data-tab=dorm]').click();const x=q('[data-a=sheet][data-s=ident]')[0];if(x)x.click();return !!x},close=()=>q('#sheet button[data-a=close]')[0]?.click(),
      kx=(k,v)=>{const x=q(`#sheet [data-a=kx][data-k=${k}]`+(v?`[data-v="${v}"]`:''))[0];if(x){x.click();return true}return false};
    if(!S.clues.includes('missList'))return false;
    const cc=()=>__game.S.cc||{out:{},miss:0};if(cc().name)return false;
    const k=S.day+':'+S.slot;if(at13===k)return false;
    if(mode==='random'){at13=k;if(Math.random()>=.25||!sb())return false;const s0=__game.S.slot;for(let i=0;i<20;i++){const o=q('#sheet [data-a=kx]');if(!o.length||__game.S.slot!==s0)break;R(o).click()}close();return __game.S.slot!==s0}
    if(mode==='naive'&&Math.random()>=.35){at13=k;return false}
    const worse=mode==='smart'?1:mode==='hint'?1.6:2.5,skill=mode==='smart'?1:mode==='hint'?.85:.65,has=c=>__game.S.clues.includes(c),left=()=>3-((cc().miss||0)%3);
    for(const w in WHO13){if(cc().out[w])continue;const [part,evs]=WHO13[w],ev=evs.find(has);if(!ev||(part!=='alive'&&!has(ROW13[part])))continue;
      if(left()===1&&Math.random()<.6){at13=k;return false}
      const bad=no13[w]||(no13[w]={}),wrong=['alive',...Object.keys(ROW13)].filter(x=>x!==part&&!bad[x]&&(x==='alive'||has(ROW13[x])));
      const p=wrong.length&&Math.random()<ERR13[w]*worse?R(wrong):part;
      if(!sb())return false;kx('who',w);kx('part',p);kx('ev',ev);const s0=__game.S.slot,d0=__game.S.day;if(!kx('ask'))continue;
      close();if(!cc().out[w]){bad[p]=1;at13=__game.S.day+':'+__game.S.slot;return true}}
    if(Object.keys(cc().out).length<5){close();return false}
    for(const c in SEE13)if(know13[c]===undefined)know13[c]=Math.random()<SEE13[c]*(FIT13[c]?skill:1/skill);
    const by={};for(const c in know13)if(know13[c]&&has(c)&&(!FIT13[c]||has(ROW13[FIT13[c]])))(by[FIT13[c]||c]=by[FIT13[c]||c]||[]).push(c);
    const lines=Object.keys(by).sort(()=>Math.random()-.5);
    if(lines.length<3||(left()===1&&Math.random()<.6)){at13=k;return false}
    const three=lines.slice(0,3).map(l=>R(by[l]));
    if(!sb())return false;for(const c of (__game.S.cc.sel.three||[]))kx('fit',c);for(const c of three)kx('fit',c);if(!kx('name')){close();return false}close();
    if(!cc().name){const d=three.filter(c=>!FIT13[c]);if(d.length)know13[d[0]]=false;at13=__game.S.day+':'+__game.S.slot}return true};
  // ตอนที่ 15: แผ่นไล่เวลาโพสต์ผ่านปุ่มจริง · คิดแบบผู้เล่นที่อ่านแฟ้ม: วางการ์ดเมื่อถือของที่เอ่ยถึงโพสต์นั้น
  // ตีความพลาดได้ (smart น้อย hint มากกว่าหน่อย naive ครึ่งต่อครึ่งและเปิดไม่บ่อย) ขั้นมือใครก็เช่นกัน · random กดปุ่มมั่ว
  let at15='',no15={};const REC15={lib:['live',['libPost']],pin:['live',['pinPost']],bug:['back',['shotMild','ledShot','firstCmt']],stair:['back',['shotMild','firstCmt','noNoti']],gone:['sched',['draftList']],mon:['sched',['draftList']],sold:['live',['loginPhone']]},
    PG15=['gonePost','draftList','shotMild','ledShot','firstCmt','loginPhone','emStyle','libPost','pinPost','noNoti'];
  const posts15=(S,mode)=>{const sb=()=>{document.querySelector('[data-tab=dorm]').click();const x=q('[data-a=sheet][data-s=posts]')[0];if(x)x.click();return !!x},close=()=>q('#sheet button[data-a=close]')[0]?.click(),
      kx=(k,v)=>{const x=q(`#sheet [data-a=kx][data-k=${k}]`+(v?`[data-v="${v}"]`:''))[0];if(x){x.click();return true}return false};
    const cc=()=>__game.S.cc||{put:{},miss:0};if(cc().done)return false;
    if(mode==='random'){if(Math.random()>=.06||!sb())return false;const s0=__game.S.slot;for(let i=0;i<16;i++){const o=q('#sheet [data-a=kx]');if(!o.length||__game.S.slot!==s0)break;R(o).click()}close();return __game.S.slot!==s0}
    const k=S.day+':'+S.slot;if(at15===k)return false;if(mode==='naive'&&Math.random()>=.2){at15=k;return false}
    const has=c=>__game.S.clues.includes(c),err=mode==='smart'?.12:mode==='hint'?.18:.5;
    for(const id in REC15){if(cc().put[id]||(id==='sold'&&S.day<3))continue;const [mode0,evs]=REC15[id],good=evs.filter(has);if(!good.length)continue;
      let m=mode0,ev=R(good);if(Math.random()<err){const wm=['live','sched','back'].filter(x=>x!==mode0&&!no15[id+x]),we=PG15.filter(x=>has(x)&&!evs.includes(x)&&!no15[id+x]);if(wm.length&&(Math.random()<.6||!we.length))m=R(wm);else if(we.length)ev=R(we)}
      if(!sb())return false;kx('post',id);kx('mode',m);kx('ev',ev);const s0=__game.S.slot;const sent=kx('put');close();if(!sent)continue;
      if(!cc().put[id]){if(m!==mode0)no15[id+m]=1;else no15[id+ev]=1;at15=__game.S.day+':'+__game.S.slot;return __game.S.slot!==s0}return true}
    if(Object.keys(cc().put).length===7){const right=['bug','stair','sold'],three=Math.random()<(mode==='smart'?.8:mode==='hint'?.75:.35)?right:Object.keys(REC15).sort(()=>Math.random()-.5).slice(0,3);
      if(!sb())return false;for(const x of (cc().sel.h||[]))kx('hand',x);for(const x of three)kx('hand',x);const s0=__game.S.slot;kx('hands');close();at15=__game.S.day+':'+__game.S.slot;return !!cc().done||__game.S.slot!==s0}
    at15=k;return false};
  // ตอนที่ 7: smart/hint จัดกระดานแผนผ่านปุ่มในแผ่นทุกช่วง เห็นเฉพาะจุดอ่อนที่รู้แล้ว (เหมือนผู้เล่น) random กดปุ่มบนกระดานแบบสุ่มบ้าง naive ไม่เปิดกระดาน
  let planAt='';
  const plan7=(S,mode)=>{const X=CASE.plan;if(!X.planEdit(S))return false;const sb=q('[data-a=sheet][data-s=plan]')[0];if(!sb)return false;
    document.querySelector('[data-tab=dorm]').click();q('[data-a=sheet][data-s=plan]')[0].click();const kx=sel=>{const x=q('#sheet [data-a=kx]'+sel)[0];if(x){x.click();return true}return false};
    if(mode==='random'){for(let i=0;i<6;i++){const o=q('#sheet [data-a=kx]').filter(b=>b.dataset.k!=='rh');if(!o.length)break;R(o).click()}q('#sheet button[data-a=close]')[0]?.click();return true}
    const o=X.O(S),W=CASE.plan.WEAK,used=new Set();
    for(const rl of Object.keys(X.ROLE)){const cs=X.CAND[rl].filter(w=>X.JOIN[w](S)&&!used.has(w)&&!(w==='mai'&&!S.flags.maiTurned&&(S.flags.maiExposed||CASE.cnt(S,'hand')>=2)));
      const sc=w=>((S.stk||{})['l_'+w]||0)-(W[w]&&S.clues.includes(W[w].c)?2:0)+(X.CAND[rl][0]===w?.5:0);cs.sort((a,b)=>sc(b)-sc(a));const best=cs[0]||null;
      if(best){used.add(best);if(o.team[rl]!==best)kx(`[data-k=role][data-r=${rl}][data-w=${best}]`)}}
    for(const k of X.RUN){const st=X.SD[k];kx(`[data-k=step][data-st=${k}]`);const p=o.steps[k];
      if(!p.w||!X.inTeam(S,p.w)||!st.role.includes(X.roleOf(S,p.w))){const w=X.team(S).find(w=>st.role.includes(X.roleOf(S,w)));if(w)kx(`[data-k=who][data-st=${k}][data-w=${w}]`)}
      st.props.forEach(x=>{if(x.need(S)&&!p.p.includes(x.id))kx(`[data-k=prop][data-st=${k}][data-p=${x.id}]`)});
      const ks=X.issues(S,k).filter(x=>x.known).map(x=>x.k),cn=st.cons.filter(x=>x.need(S));
      const best=cn.map(x=>({x,n:ks.filter(k=>x.cover.includes(k)).length,m:x.cover.length})).sort((a,b)=>b.n-a.n||b.m-a.m)[0];
      if(best&&p.c!==best.x.id)kx(`[data-k=con][data-st=${k}][data-c=${best.x.id}]`);
      kx('[data-k=back]')}
    q('#sheet button[data-a=close]')[0]?.click();return false};
  // ตอนที่ 6: ท่าของเขาที่ตั้งรับได้ด้วยปุ่มในแท็บหอพัก (smart/hint เห็นประกาศเมื่ออ่านเขาออกครบสอง และตั้งรับบ้าง)
  // ตอนที่ 9: กระดานทายเหตุ smart/hint อ่านจดหมายแบบผู้เล่น (ตอนจากโต๊ะจดหมายถ้าจับคู่แล้ว ที่จากรหัสที่ถอดแล้ว เวลาจากเลขท้าย แบบกลับด้านอ่านพลาดบ่อยกว่า)
  // แล้วเลือกคนเฝ้าที่รู้กติกาแล้วและเชื่อได้กับคำทายนั้น ไม่มีใครก็เฝ้าเอง · naive ทายครึ่งหนึ่งของคืนแบบเดาเวลา · random ทายสุ่มบ้าง
  const pred9=(S,mode)=>{const X=CASE.cc,d=S.day,c=X.CC(S);if(d>6||!X.hasL(S,d)||c.pred[d])return false;const sb=q('[data-a=sheet][data-s=pred]')[0];if(!sb)return false;
    const sm=mode==='smart'||mode==='hint',t=X.truthOf(S,d),has=x=>S.clues.includes(x),Rn=a=>a[Math.random()*a.length|0];let g;
    if(sm){const ck=X.DP.find(x=>x.L===d&&x.k&&c.desk[x.id]);g={c:ck||Math.random()<.6?t.c:Rn([1,2,3,4,5,6]),at:(d===1?Math.random()<.7:has('c'+(d-1))&&Math.random()<.75||Math.random()<.12)?t.at:Rn(X.AT),w:Math.random()<(has('L'+d+'b')?.5:.7)?t.w:Rn([1,2,3])};
      const ks=Object.keys(X.STK).filter(k=>k!=='me'&&X.stkOn(S,k)&&X.STK[k].know&&has(X.STK[k].know)&&X.STK[k].ok(S,d,g)).concat(X.STK.por.on(S)?['por']:[]);g.st=ks.length?Rn(ks):'me'}
    else if(mode==='naive'){if(Math.random()<.5)return false;g={c:Rn([1,2,3,4,5,6]),at:Math.random()<.4?t.at:Rn(X.AT),w:Math.random()<.5?t.w:Rn([1,2,3]),st:'me'}}
    else{if(Math.random()<.6)return false;g={c:Rn([1,2,3,4,5,6]),at:Rn(X.AT),w:Rn([1,2,3]),st:Rn(Object.keys(X.STK).filter(k=>X.stkOn(S,k)))}}
    sb.click();for(const [k,v] of [['pc',g.c],['pa',g.at],['pw',g.w],['ps',g.st]])q(`#sheet [data-a=kx][data-k=${k}][data-v="${v}"]`)[0]?.click();q('#sheet [data-a=kx][data-k=pgo]')[0]?.click();q('#sheet button[data-a=close]')[0]?.click();return true};
  const PRE6={charm:'post',turn:'post',tidy:'shot203',complain:'callaunt',retract:'warnjam',scare:'warntle',letter:'modlog',pull:'muktea',fac:'shotfac',car:'shotcar'};
  for(let n=0;n<N;n++){
   if(NOMEM)localStorage.removeItem(CASE.save+'_mem');q('[data-a=restart]')[0]?.click();let S=__game.S;if(S.phase!=='intro'){localStorage.removeItem(CASE.save);location.hash='';}
   let predAt=0,desk9=0,deskD=0;no12={};at12='';know13={};no13={};at13='';no14={};at14=-1;at15='';no15={};at16='';let steps=0,chT={},use={chain:0,board:0,re:0,pm:0,arc:0,talk:0,ins:0,fix:0,rent:0,low:0,meal:0,hint:0,lie:0,broke:0,memo:0,snoop:0,threat:0,cam:0},minT=100,maxH=0;
   // แบบฟอร์ม: smart รู้คำตอบ แต่เลือกได้เฉพาะคำที่หลักฐานเปิดไว้แล้ว
   const conclude=(boss,hand)=>{let f;const NB=(CASE.need&&CASE.need.boss)||4,NH=(CASE.need&&CASE.need.hand)||4;
     const KS=CASE.concl.keys||['doer','method','motive','boss'];
     if(mode==='random'){f={};for(const k of KS)f[k]=R(__opts(k))}
     else if(!KS.includes('doer')){const o=k=>__opts(k).includes(TF[k])?TF[k]:'?';f=boss>=NB?Object.fromEntries(KS.map(k=>[k,k==='boss'?TRUTH.boss:o(k)])):hand>=NH?{boss:TRUTH.hand}:{boss:R(__opts('boss'))}}
     else{const o=k=>__opts(k).includes(TF[k])?TF[k]:'?';
       f=boss>=NB?Object.fromEntries(KS.map(k=>[k,k==='doer'?TF.doer:k==='boss'?TRUTH.boss:o(k)])):hand>=NH?{doer:TRUTH.hand,boss:'none'}:{doer:R(__opts('doer')),boss:'none'}}
     __fill(f);return __submit()};
   while(steps++<800){S=__game.S;minT=Math.min(minT,S.trust);maxH=Math.max(maxH,S.heat);
    if(S.phase==='end')break;
    if(S.phase==='intro'){q('[data-a=start]')[0].click();continue}
    if(S9&&(S.phase==='dusk'||(S.phase==='play'&&(mode!=='smart'&&mode!=='hint'||Math.random()<.08)))&&predAt!==S.day){predAt=S.day;if(pred9(S,mode)){use.board++;continue}}
    if(S.phase==='dusk'){q('[data-a=dusk]')[0].click();continue}
    if(S.phase==='sleep'){q('[data-a=sleep]')[0].click();continue}
    // มินิเกม (เมื่อไม่ได้ใส่ ?nomg=1): random สุ่มชนะ พลาด ข้าม แบบอื่นจ่ายราคาข้ามเหมือน ?nomg=1
    if(S.phase==='mg'){const r=mode==='random'?R(['solve','fail','skip']):'skip';__mg[r]();if(__game.S.phase==='mg')__mg.ok();continue}
    if(S.phase==='chat'){const qa=q('[data-a=qans]'),da=q('[data-a=dmans]'),cd=q('[data-a=chatdone]');
      if(qa.length){const k=x=>qa.find(b=>b.dataset.k===x);(mode==='smart'||mode==='hint'?(S.money>=600&&k('mediate'))||(S.trust>=40&&k('fine'))||k('ignore')||k('mediate')||qa[0]:R(qa)).click();continue}
      if(da.length){const o=CASE.arcs[S.chat.dm].beats[0].opts,i=o.findIndex(x=>x.go==='next');(mode==='smart'||mode==='hint')&&i>=0?da[i].click():R(da).click();continue}
      // แชตส่วนตัว: smart/hint เลือกข้อที่ค่ารวมดีที่สุด (ความไว้ใจ เงิน และถูกจับตาเมื่อสูง) naive/random สุ่ม
      const pa=q('[data-a=pmans]');if(pa.length){const x=__game.pmOf(S.chat.pv);let bi=0,bv=-1e9;
        if(mode==='smart'||mode==='hint')x.opts.forEach((o,i)=>{if(!pa.find(b=>+b.dataset.i===i))return;const f=Object.assign({},(typeof o.r==='function'?o.r(S):o.r)[1],o.later&&o.later.fx);
          const v=(f.trust||0)+(f.money||0)/200-(f.heat||0)*(S.heat>=30?.6:.2);if(v>bv){bv=v;bi=i}});
        ((mode==='smart'||mode==='hint')?pa.find(b=>+b.dataset.i===bi):R(pa)).click();use.pm++;continue}
      if(cd.length){cd[0].click();continue}}
    if(modal()&&q('[data-a=arcopt]').length){const o=q('[data-a=arcopt]'),w=document.querySelector('.talk img')?.alt;
      const ar=Object.keys(CASE.arcs).find(k=>CASE.P[k].name===w),opts=ar?CASE.arcs[ar].beats[(S.arc[ar]||{b:0}).b].opts:[],i=opts.findIndex(x=>x.go==='next');
      ((mode==='smart'||mode==='hint')&&i>=0?o[i]:R(o)).click();use.arc++;continue}
    // ตอนที่ 14: smart/hint อ่านป้ายบนปุ่ม ไม่เลือกทางที่จบคดีทันที เปิดสัญญาณ ฝากของกับดาริน ทิ้งคนเจ็บ หรือปิดม่านเด็กไว้ · naive ระวังแบบนั้นราวแปดในสิบ random สุ่ม
    if(S29&&S.phase==='node'&&(mode==='smart'||mode==='hint')){const c=q('[data-a=pick]').filter(b=>!b.disabled),n=S.node,p=n==='f4'?[0,1,1,2,3]:n==='f3'?[0,1,1,1,2]:n==='f1'||n==='n4'?[0]:null,w=p&&R(p),x=p&&c.find(b=>b.dataset.i==w);if(x){x.click();continue}}
    if(S28&&S.phase==='node'&&(mode==='smart'||mode==='hint')){const c=q('[data-a=pick]').filter(b=>!b.disabled),n=S.node,p=n==='f4'?[0,1,1,2]:n==='f2'?[0,1,2,3,3,3]:n==='c_run'?[0,0,1,2]:n==='n4'?[0,1]:null,w=p&&R(p),x=p&&c.find(b=>b.dataset.i==w);if(x){x.click();continue}}
    if(S27&&S.phase==='node'&&(mode==='smart'||mode==='hint')){const c=q('[data-a=pick]').filter(b=>!b.disabled),n=S.node,p=n==='f4'?[0,1,2,2]:n==='f3'?[1,1,0]:n==='c_boss'?[0,0,1]:n==='n4'?[0,1]:n==='f1'?[0,0,1]:null,w=p&&R(p),x=p&&c.find(b=>b.dataset.i==w);if(x){x.click();continue}}
    // s42 ฉากเรียกชื่อ: คนที่ได้ชื่อมาแล้วส่วนใหญ่เรียกถูก คนที่รีบเรียกชื่อที่เคยอ่านเจอในทะเบียน
    if(CASE.id==='s42'&&S.phase==='node'&&S.node==='f3'&&mode!=='random'){const c=q('[data-a=pick]').filter(b=>!b.disabled),x=c.find(b=>b.textContent.includes('คงอยู่'));if(x&&Math.random()<(mode==='naive'?.6:.88)){x.click();continue}}
    if(S30&&S.phase==='node'&&mode!=='random'){const c=q('[data-a=pick]').filter(b=>!b.disabled),n=S.node,sm=mode!=='naive',p=S38&&(n==='sg'||n==='c_stamp'||n==='c_ride'||n==='c_sign'||n==='c_form'||n==='c_boat'||n==='c_rest'||n==='n4')?(n==='sg'?(sm?[0,0,0,1]:[0,1]):n==='n4'?(sm?[0,0,0,1,1,1,1,2,2]:[0,0,0,1,1,1,2]):(sm?[0,0,0,0,1,1,1,1,1,2]:[0,0,1,1,2])):S37&&n==='sg'?(sm?[0,0,0,1]:[0,1]):S37&&(n==='c_wind'||n==='c_stand'||n==='n4')?(n==='c_wind'?(sm?[0,0,0,0,1,1,1,1,1,2]:[0,0,1,1,2]):n==='c_stand'?(sm?[0,0,0,0,1,1,1,1,1,2]:[0,0,1,1,2]):(sm?[0,0,0,1,1,1,1,2,2]:[0,0,0,1,1,1,2])):S36&&(n==='c_form'||n==='c_star'||n==='n4')?(n==='c_form'?(sm?[0,0,0,0,1,1,1,1,1,2]:[0,0,1,1,2]):n==='c_star'?(sm?[0,0,0,0,1,1,1,1,1,2]:[0,0,1,1,2]):(sm?[0,0,0,1,1,1,1,2,2]:[0,0,0,1,1,1,2])):S35&&(n==='c_tape'||n==='c_step'||n==='n4')?(n==='c_tape'?(sm?[0,0,0,0,1,1,1,1,1,2]:[0,0,1,1,2]):n==='c_step'?(sm?[0,0,0,0,2,2,2,2,2,1]:[0,0,2,2,1]):(sm?[0,0,0,1,1,1,1,2,2,3]:[0,0,0,1,1,1,2,3])):S34&&(n==='c_tape'||n==='c_lie')?(n==='c_tape'?(sm?[0,0,0,0,1,1,1,1,1,2]:[0,0,1,1,2]):(sm?[0,0,0,0,2,2,2,2,2,1]:[0,0,2,2,1])):S33&&n==='n4'?(sm?[0,0,0,1,1,1,1,1,1,2]:[0,0,0,1,1,1,1,2]):S33&&(n==='c_hide'||n==='c_bag')?(n==='c_hide'?(sm?[0,0,0,0,2,2,2,2,2,1]:[0,0,2,2,1]):(sm?[0,0,0,0,1,1,1,1,1,2]:[0,0,1,1,2])):n==='c_let'?(sm?[0,0,0,0,0,0,0,2,2,2,2,2,2,1]:[0,0,2,2,1]):n==='c_train'&&!S.flags.lamp?(sm?[0,0,0,0,0,0,0,0,1]:[0,0,0,1]):n==='c_door'?(sm?[0,0,0,2,2,2,2,1]:[0,0,2,2,1]):(S31||S32)&&n==='n4'?(sm?[0,0,0,1,1,1,1,1,1,2]:[0,0,0,1,1,1,1,2]):n==='c_gap'?(sm?[0,0,0,2,2,2,2,1]:[0,0,2,2,1]):n==='n4'?(sm?[0,0,0,1,1,1,1,1,1,2]:[0,0,0,1,1,1,1,2]):null,w=p&&R(p),x=p&&c.find(b=>b.dataset.i==w);if(x){x.click();continue}}
    if(S26&&S.phase==='node'&&(mode==='smart'||mode==='hint')){const c=q('[data-a=pick]').filter(b=>!b.disabled),n=S.node,p=n==='c_meet'?[0,0,2]:n==='n4'?[0,1]:n==='c_real'?[0,0,0,1]:n==='c_test'?[0,1,1,2]:n==='f1'?[0,0,1]:null,w=p&&R(p),x=p&&c.find(b=>b.dataset.i==w);if(x){x.click();continue}}
    if(S25&&S.phase==='node'&&(mode==='smart'||mode==='hint')){const c=q('[data-a=pick]').filter(b=>!b.disabled),n=S.node,p=n==='c_poison'?[0,1]:n==='c_song'?[0,0,2]:n==='n4'?[0,1]:n==='f3'?[0,0,1,2]:null,w=p&&R(p),x=p&&c.find(b=>b.dataset.i==w);if(x){x.click();continue}}
    if(S24&&S.phase==='node'&&(mode==='smart'||mode==='hint')){const c=q('[data-a=pick]').filter(b=>!b.disabled),n=S.node,p=n==='c_first'?[0,1,1,2,2]:n==='c_klin'?[0,1]:n==='c_lamp'?[0,0,2]:n==='n4'?[0,1]:n==='f3'?[0,0,1,2]:n==='pz1'?[3]:null,w=p&&R(p),x=p&&c.find(b=>b.dataset.i==w);if(x){x.click();continue}}
    if(S23&&S.phase==='node'&&(mode==='smart'||mode==='hint')){const c=q('[data-a=pick]').filter(b=>!b.disabled),n=S.node,p=n==='c_sign'?[1,1,2,0]:n==='c_shut'?[0,1]:n==='n4'?[0,1]:n==='n1'?[0,1]:null,w=p&&R(p),x=p&&c.find(b=>b.dataset.i==w);if(x){x.click();continue}}
    if(S22&&S.phase==='node'&&(mode==='smart'||mode==='hint')){const c=q('[data-a=pick]').filter(b=>!b.disabled),n=S.node,p=n==='c_offer'?[1,1,2,0]:n==='c_rain'?[0,1]:n==='n4'?[0,1]:null,w=p&&R(p),x=p&&c.find(b=>b.dataset.i==w);if(x){x.click();continue}}
    if(S21&&S.phase==='node'&&(mode==='smart'||mode==='hint')){const c=q('[data-a=pick]').filter(b=>!b.disabled),n=S.node,p=n==='c_form'?[1,1,2,0]:n==='c_last'?[1,2]:n==='n4'?[0,1]:null,w=p&&R(p),x=p&&c.find(b=>b.dataset.i==w);if(x){x.click();continue}}
    if(S20&&S.phase==='node'&&(mode==='smart'||mode==='hint')){const c=q('[data-a=pick]').filter(b=>!b.disabled),by=k=>c.find(b=>b.dataset.i==k),six=S.clues.includes('sixTimes'),p={c_quit:[1,1,2,0],c_line:six?[0,0,2,1]:[1,1,0],c_hold:[0],c_know:six?(S.trust>=50?[0,2]:[2,2,0,1]):[0,0,1],c_dinner:[1]}[S.node];
      if(p){const x=by(Math.random()<.75?p[0]:R(p))||R(c);x.click();continue}}
    if(S19&&S.phase==='node'&&(mode==='smart'||mode==='hint')){const c=q('[data-a=pick]').filter(b=>!b.disabled),by=k=>c.find(b=>b.dataset.i==k),p={c_sign:[3,1,1,0,2],c_nik:[1,1,2,0,3],c_go:[1,1,2,3,0],c_voice:[0,0,3,1,2,4]}[S.node];
      if(p){const x=by(Math.random()<.75?p[0]:R(p))||R(c);x.click();continue}}
    if(S18&&S.phase==='node'){const c=q('[data-a=pick]').filter(b=>!b.disabled),sm=mode==='smart'||mode==='hint';let pick=R(c);
      const safe=c.filter(b=>!/อาจไม่ได้กลับขึ้นมา|เล่าทุกอย่าง|กลับไปดู|ยังไม่ทำอะไร/.test(b.textContent));
      if(/^f[1-4]$/.test(S.node)&&mode!=='random')pick=safe[0]||c[0];else if(sm||(mode==='naive'&&Math.random()<.75))pick=R(safe.length?safe:c);
      pick.click();use.node=(use.node||0)+1;continue}
    if(S17&&S.phase==='node'){const c=q('[data-a=pick]'),sm=mode==='smart'||mode==='hint';let pick=R(c);
      const safe=c.filter(b=>!/จบคดี|จบตรงนี้|กล่องจะไม่เหลือ|ถูกเผา|อยู่ในมือเขา|กลับไปดู/.test(b.textContent));
      if(S.node==='c_sign'&&(sm||Math.random()<.7))pick=c.find(b=>b.dataset.i!=='0')||c[0];
      else if(S.node==='c_tin'&&(sm?Math.random()<.92:Math.random()<.75))pick=c.find(b=>b.dataset.i==='1')&&Math.random()<.5?c.find(b=>b.dataset.i==='1'):c[0];
      else if(S.node==='n5'&&sm)pick=c.find(b=>b.dataset.i===(S.heat>=70?'1':'0'))||c[0];
      else if(/^f[1-4]$/.test(S.node)&&mode!=='random')pick=c[0];
      else if(sm||(mode==='naive'&&Math.random()<.8))pick=R(safe.length?safe:c);
      pick.click();use.node=(use.node||0)+1;continue}
    if(S14&&S.phase==='node'){const c=q('[data-a=pick]'),sm=mode==='smart'||mode==='hint',lb=b=>b.textContent;let pick=R(c);
      const safe=c.filter(b=>!/จบคดีทันที|ม่านจะเปิดทุกบาน|คืนนี้จบตรงนี้|อยู่ในมือคนอื่น|ไม่มีใครดูคนเจ็บ|ตามลำพัง|ยังอยู่ในห้องที่กด|กลับไปดูหน้าสรุป|กลับไปดูแฟ้ม/.test(lb(b)));
      if(S.node==='open'){const rdy=(S.cc||{}).done&&CASE.cnt(S,'boss')>=6&&CASE.cnt(S,'hand')>=4;pick=sm?(rdy||S.cond<30?c[0]:c[c.length-1]):mode==='naive'?R(c):R(c)}
      else if(S.node==='f3'&&sm)pick=c.find(b=>b.dataset.i==='0')||c.find(b=>b.dataset.i==='1')||c[0];
      else if(sm||(mode==='naive'&&Math.random()<.8))pick=R(safe.length?safe:c);
      pick.click();use.node=(use.node||0)+1;continue}
    // ตอนนาฬิกาชั่วโมง (ตอนที่ 4): smart/hint ไม่เลือกทางที่ปิดคดีกลางคัน ไม่ยั่วคนร้าย และไม่บอกฝั่งเสี่ยว่าจะแจ้งตำรวจ ที่ซ่อนเลือกเรียกตำรวจก่อน
    if(S.phase==='node'&&CASE.clock){const c=q('[data-a=pick]'),sm=mode==='smart'||mode==='hint',lb=b=>(b.querySelector('small')||{}).textContent||'';let pick=R(c);
      if(sm){const safe=c.filter(b=>!/ปิดคดีตอนนี้|ยั่ว|ฝั่งเสี่ยกิมจะรู้|ทนายจะเป็นคนจัดการ/.test(lb(b))&&!/ถอยกลับ|ส่งเรื่องให้ทนาย/.test(b.textContent));
        if(S.node==='x_hide')pick=safe[0]||c[0];
        else if(S.node==='f_'+TRUTH.boss){const pub=c[0],send=c.find(b=>/ส่งแฟ้ม/.test(b.textContent));pick=(S.trust+(S.ally||0)>=55&&!/ยังไม่มี/.test(lb(pub)))||!send?pub:send}
        else if(S.node.startsWith('f_'))pick=c[0];
        else if(safe.length)pick=R(safe)}
      else if(mode==='naive'&&S.node.startsWith('f_'))pick=c[0];
      else if(mode==='naive'&&S.node==='x_hide'&&/ถอยกลับ/.test(pick.textContent))pick=c[0];
      pick.click();use.node=(use.node||0)+1;continue}
    // ตอนที่ 5: ไฟดับกลางห้องโถง smart/hint เปิดทั้งห้าชิ้นเมื่อกระดานครบและคนพร้อมฟัง ไม่งั้นปิดแฟ้มเงียบๆ เมื่อโยงได้สามชิ้น naive เปิดเสมอ
    if(S.phase==='node'&&S.node==='f_lam'){const c=q('[data-a=pick]'),hd=CASE.cnt(S,'hand');let pick=mode==='random'?R(c):mode==='naive'?c[0]:(S.chain.length>=5&&S.trust+(S.ally||0)>=65)?c[0]:(S.chain.length>=3&&hd>=4)?c[1]:c[0];pick.click();use.node=(use.node||0)+1;continue}
    // ตอนที่ 5: smart/hint ไม่ปล่อยคนลงเรือที่บอกไว้ว่าอาจไม่กลับมา
    if(S.phase==='node'&&S5&&(mode==='smart'||mode==='hint')&&!S.node.startsWith('f_')){const c=q('[data-a=pick]'),lb=b=>(b.querySelector('small')||{}).textContent||'';const safe=c.filter(b=>!/ไม่กลับมา/.test(lb(b)));R(safe.length?safe:c).click();continue}
    // ตอนที่ 6: ห้องบรรยาย smart/hint เดินลงไปเมื่อครบ ส่งแฟ้มเงียบเมื่อมีข้อมูลของฝ้ายแต่ยังไม่ครบ naive เดินลงไปเสมอ · กลางคืน smart/hint ไม่รับซองเงินและไม่ขึ้นดาดฟ้าคนเดียว
    if(S6&&S.phase==='node'){const c=q('[data-a=pick]'),sm=mode==='smart'||mode==='hint',lb=b=>(b.querySelector('small')||{}).textContent||'';let pick=R(c);
      if(S.node==='f_pakin'){const hd=CASE.cnt(S,'hand'),bs=CASE.cnt(S,'boss'),raw=S.clues.includes('rawData');
        pick=mode==='random'?R(c):mode==='naive'?c[0]:(raw&&hd>=4&&S.flags.mukTurn&&S.trust+(S.ally||0)>=55)?c[0]:(raw&&bs>=4&&hd>=3)?c[1]:c[0]}
      else if(sm){const safe=c.filter(b=>!/จบที่นี่|ไม่มีพยาน/.test(lb(b)));pick=R(safe.length?safe:c)}
      pick.click();use.node=(use.node||0)+1;continue}
    if(S7&&S.phase==='node'){const c=q('[data-a=pick]'),sm=mode==='smart'||mode==='hint',X=CASE.plan,lb=b=>(b.querySelector('small')||{}).textContent||'';let pick=R(c);
      if(/^r[1-6]$/.test(S.node)&&sm){const cu=X.R(S).cur||{};const nab=c.filter(b=>!/ยกเลิกทั้งแผน/.test(b.textContent));
        if(cu.o==='wobble')pick=nab.find(b=>/^แผนสำรอง/.test(b.textContent.trim()))||nab[0];else if(cu.o==='clean')pick=nab[0];
        else{const good=nab.filter(b=>!/ไม่ได้|แผนจบ|ลายเซ็น|ถูกเห็น|ถูกจับได้|มาช้า/.test(lb(b)));pick=good[0]||nab.find(b=>!/แผนจบ/.test(lb(b)))||nab[0]}}
      else if(S.node==='f_oat')pick=mode==='random'?R(c):mode==='naive'?c[0]:X.recN(S)>=1?c[0]:c[1];
      else if(S.node==='n4'&&sm&&!c[0].disabled)pick=c[0];
      else if(S.node==='m6'&&sm)pick=c.find(b=>/เลื่อนซองคืน/.test(b.textContent))||c[0];
      pick.click();use.node=(use.node||0)+1;continue}
    // ตอนที่ 8: ฉากที่จบเกมเอง (ขายหอ เลิกขุด) ป้ายบอกไว้ smart/hint ไม่เลือก naive เลือกบ้าง · ห้องสอบสวน smart/naive เปิดทุกอย่าง
    if(S8&&S.phase==='node'){const c=q('[data-a=pick]'),sm=mode==='smart'||mode==='hint',lb=b=>(b.querySelector('small')||{}).textContent||'';let pick=R(c);
      const safe=c.filter(b=>!/จบที่นี่|เป็นของบริษัท/.test(lb(b)));
      if(S.node==='f_ochit')pick=mode==='random'?R(c):c[0];
      else if(sm||(mode==='naive'&&Math.random()<.8))pick=R(safe.length?safe:c);
      pick.click();use.node=(use.node||0)+1;continue}
    // ตอนที่ 9: ฉากที่จบเกมเอง (ยกให้ตำรวจ) ป้ายบอกไว้ smart/hint ไม่เลือก · เช้าและกลางดึก smart/hint ส่งให้สารวัตรเกือบทุกครั้ง · ถอดรหัสเอง · ห้องออฟฟิศ smart ให้พิมอ่านของฝ้ายเมื่อมี
    if(S9&&S.phase==='node'){const c=q('[data-a=pick]'),sm=mode==='smart'||mode==='hint',lb=b=>(b.querySelector('small')||{}).textContent||'';let pick=R(c);
      const safe=c.filter(b=>!/คดีนี้จะเป็นของตำรวจ/.test(lb(b)));
      if(S.node==='f_pim')pick=mode==='random'?R(c):sm?(c.find(b=>/อ่านข้อความสุดท้าย/.test(b.textContent))||c[0]):c[0];
      else if(sm&&/^q\d$/.test(S.node))pick=c[0];
      else if(sm&&/^(o1|m\d|n\d)$/.test(S.node))pick=(Math.random()<.85&&c.find(b=>/ส่ง/.test(b.textContent)))||R(safe.length?safe:c);
      else if(sm||(mode==='naive'&&Math.random()<.85))pick=R(safe.length?safe:c);
      pick.click();use.node=(use.node||0)+1;continue}
    // ตอนที่ 10: ฉากที่จบเกมเอง (รับสารภาพ วิ่งตาม ซัดทอดป้า รับแทนป้า) ป้ายบอกไว้ smart/hint ไม่เลือก naive เลือกบ้าง
    // ในศาล smart/hint คัดค้านหรือซักค้านเมื่อปุ่มเปิด ชี้ประโยคที่ของในมือแย้งได้ (ถูกราวสามในสี่) ยื่นของที่ตรงคำถาม (ถูกราวแปดในสิบ) naive ปล่อยผ่านบ่อย
    if(S10&&S.phase==='node'){const c=q('[data-a=pick]'),sm=mode==='smart'||mode==='hint',X=CASE.cc,lb=b=>(b.querySelector('small')||{}).textContent||'',nd=S.node||'';let pick=R(c);
      const bad=b=>/ป้าเป็นคนสั่ง|รับผิดทุกข้อ|รับสารภาพ|วิ่งตาม|กลับไปดูแฟ้ม/.test(b.textContent),safe=c.filter(b=>!bad(b));
      const kOf=()=>'k'+nd.slice(2);
      if(mode==='random')pick=R(c);
      else if(/^f_/.test(nd))pick=sm?(Math.random()<.5?c[1]:c[0]):(Math.random()<.85?c[0]:R(c));
      else if(/^ck\d$/.test(nd)){const ct=X.CT[kOf()];pick=sm?(ct.con.k==='ex'&&ct.ex.ok(S)&&c[0]&&!c[0].disabled?c[0]:c.find(b=>/^ซักค้าน/.test(b.textContent))||c[c.length-1]):(Math.random()<.3?R(c):c[c.length-1])}
      else if(/^cx\d$/.test(nd)){const ct=X.CT[kOf()],li=(ct.con.lie||[0])[0];pick=sm&&Math.random()<.75?c[li]||c[0]:R(c)}
      else if(/^cy\d$/.test(nd)){const ct=X.CT[kOf()],ok=c.find(b=>(ct.con.ref||[]).some(r=>S.clues.includes(r)&&b.textContent.includes(CASE.C[r].t)));pick=sm&&ok&&Math.random()<.8?ok:R(c)}
      else if(nd==='t0'){const n=X.LK.filter(l=>X.lkDocs(l).some(d=>S.clues.includes(d))||X.allyOK(S,l)).length;pick=sm?(n>=4?c[0]:c[1]):(Math.random()<.5?c[0]:c[1])}
      else if(/^t[1-5]$/.test(nd)){const l=X.LK[+nd[1]-1],ok=c.find(b=>X.lkDocs(l).some(d=>S.clues.includes(d)&&b.textContent==='ยื่น'+CASE.C[d].t+lb(b))),al=c.find(b=>/ขึ้นยืนยันแทนเอกสาร/.test(b.textContent));
        pick=sm?(ok&&Math.random()<.8?ok:al||(Math.random()<.5?R(c):c[c.length-1])):R(c)}
      else if(sm||(mode==='naive'&&Math.random()<.85))pick=R(safe.length?safe:c);
      pick.click();use.node=(use.node||0)+1;continue}
    // ตอนที่ 12: smart/hint อ่านป้ายบนปุ่ม ไม่เลือกทางที่บอกว่าคดีจบ ทางที่บอกว่าไม่มีคนของคุณอยู่ หรือทางที่บอกว่าจะถามเขาไม่ได้อีก · ฉากปิดให้ทุกคนพูดเองเมื่อปุ่มเปิด ไม่งั้นไปต่อ
    if(S12&&S.phase==='node'&&(mode==='smart'||mode==='hint')){const c=q('[data-a=pick]'),safe=c.filter(b=>!/คดีจบ|ไม่มีใครของคุณ|ถามเขาไม่ได้อีก/.test(b.textContent));
      const pick=S.node==='f1'?(c.find(b=>b.dataset.i==='0')||c.find(b=>b.dataset.i==='1')||c[0]):R(safe.length?safe:c);pick.click();use.node=(use.node||0)+1;continue}
    // ตอนที่ 13: smart/hint อ่านป้ายบนปุ่ม ไม่เลือกทางที่บอกว่าคดีจบ ไม่มีคนเฝ้า หรือจบแบบดีที่สุดไม่ได้ · ฉากปิดตอบตามสรุปของตัวเอง
    if(S13&&S.phase==='node'&&(mode==='smart'||mode==='hint')){const c=q('[data-a=pick]'),safe=c.filter(b=>!/คดีจบ|รถจะออกก่อนสว่าง|ไม่มีใครเฝ้า|จบแบบดีที่สุดไม่ได้/.test(b.textContent));
      const pick=S.node==='f1'?(c.find(b=>b.dataset.i==='0')||c[0]):R(safe.length?safe:c);pick.click();use.node=(use.node||0)+1;continue}
    // ตอนที่ 15: smart/hint อ่านป้ายบนปุ่ม ไม่เลือกทางที่บอกว่าคดีจบ หรือฝากแฟ้มกับคนที่จะเอาออกอากาศ · ฉากปิดไม่ถอยกลับ
    if(S15&&S.phase==='node'&&(mode==='smart'||mode==='hint')){const c=q('[data-a=pick]'),safe=c.filter(b=>!/คดีจบ|จบคดีทันที|ออกอากาศ/.test(b.textContent));
      const pick=S.node==='f1'?(c.find(b=>b.dataset.i==='0')||c[0]):R(safe.length?safe:c);pick.click();use.node=(use.node||0)+1;continue}
    // ตอนที่ 16: smart/hint อ่านป้ายบนปุ่ม ไม่เลือกทางที่บอกว่าจบเกมหรือมีคนอื่นหยิบแฟ้มได้ บนเวทีถามเรื่องยาถ้าปุ่มเปิด แล้วขอให้คนลุก · naive ระวังแบบนั้นราวแปดในสิบ
    if(S16&&S.phase==='node'&&mode!=='random'){const c=q('[data-a=pick]'),safe=c.filter(b=>!/จบเกมทันที|มีคนอื่นหยิบแฟ้ม|จะไม่มีใครลุก/.test(b.textContent));let pick=R(c);
      if(mode!=='naive'){pick=S.node==='f3'?(c.find(b=>b.dataset.i==='2')||c[0]):S.node==='f4'?c[0]:R(safe.length?safe:c)}else if(Math.random()<.8)pick=R(safe.length?safe:c);
      pick.click();use.node=(use.node||0)+1;continue}
    if(S.phase==='node'){const c=q('[data-a=pick]');let pick=R(c);
      if(mode!=='random'){if(S.node==='f_'+TRUTH.boss){const need=/เถียงไม่ได้/.test(c[0].textContent)&&!['duenTest','ledger'].some(x=>S.clues.includes(x));pick=S.trust>=55&&!need?c[0]:c[c.length-1]}else if(S.node.startsWith('f_'))pick=c[0]}
      pick.click();continue}
    const boss=CASE.cnt(S,'boss'),hand=CASE.cnt(S,'hand');
    if(S.phase==='accuse'){if(!conclude(boss,hand))document.querySelector('[data-a=submit]')?.click();continue}
    const ans=q('[data-a=ans]');
    if(ans.length){const g=ans.find(x=>x.dataset.k==='g'),pr=ans.find(x=>x.dataset.k==='p')||ans.find(x=>x.dataset.k==='h'),mm=ans.find(x=>x.dataset.k==='m'),lb=q('[data-a=lie]')[0];let c;
      const w=key(document.querySelector('.talk img').alt),st=CASE.T[w][S.talk[w]]||{};
      if(lb){const right=[].concat(st.lie.clue).find(x=>S.clues.includes(x));
        if((mode!=='random'&&mode!=='naive'&&right)||(mode==='random'&&Math.random()<.25)){const n0=__game.S.broke.length;lb.click();const o=q('[data-a=lieopt]');
          (o.find(x=>mode!=='random'&&x.dataset.c===right)||R(o)).click();use.lie++;if(__game.S.broke.length>n0)use.broke++;use.talk++;continue}}
      if(mm&&mode!=='random'&&mode!=='naive'){mm.click();use.memo++;use.talk++;continue}
      if(mode==='smart'||mode==='hint'){const gf=st.g?st.g[2]:{},pf=st.p?st.p[2]:{};
        const dodge=g&&g.textContent.includes('อาจโดนเลี่ยง');
        c=pr&&(dodge||(!gf.clue&&gf.stay&&pf.clue))?pr:(g||pr)}
      else c=(g&&(!pr||Math.random()<(mode==='naive'?.7:.5)))?g:pr;
      if(!c)c=R(ans);
      c.click();use.talk++;continue}
    // choose action
    const go=(tab,sel)=>{document.querySelector(`[data-tab=${tab}]`).click();return q(sel)};
    if(mode==='random'&&S.day>=4&&Math.random()<.03){if(conclude(boss,hand))continue}
    // อำนาจเจ้าของหอ: random สุ่มเปิดแผ่นแล้วเลือกสักอย่าง smart ค้นห้องบ้างเมื่อไม่มีใครเห็น
    if(mode==='random'&&Math.random()<.06){const sb=R(go('dorm','[data-a=sheet]'));if(sb){sb.click();const o=q('#sheet [data-a=snoop],#sheet [data-a=threat],#sheet [data-a=camok]');
      if(o.length){const x=R(o);use[x.dataset.a==='camok'?'cam':x.dataset.a]++;x.click();continue}q('#sheet [data-a=close]')[0]?.click()}}
    if(mode==='smart'&&S.slot===0&&S.heat<30&&Math.random()<.12){const sb=go('dorm','[data-a=sheet][data-s=snoop]')[0];if(sb){sb.click();const o=q('#sheet [data-a=snoop]');if(o.length){R(o).click();use.snoop++;continue}q('#sheet [data-a=close]')[0]?.click()}}
    // กระดานคำให้การและตรวจซ้ำ (มีเฉพาะซีซันที่มี): smart/hint ใช้เมื่อถือหลักฐานที่ค้านได้ random สุ่มกดบ้าง naive ไม่ใช้
    if(mode!=='naive'&&CASE.board&&Math.random()<(mode==='random'?.04:.5)){const B=CASE.board,L=B.lies.find(l=>!S.brd.includes(l.id)&&[].concat(B.rows[l.who].from).some(c=>S.clues.includes(c))&&(mode==='random'||[].concat(l.clue).some(c=>S.clues.includes(c))));
      const sb=L&&go('file','[data-a=sheet][data-s=board]')[0];if(sb){sb.click();const cell=q(`[data-a=bcell][data-w=${L.who}][data-t="${L.at}"]`)[0];if(cell){cell.click();const o=q('[data-a=bopt]');
        const x=mode==='random'?R(o):o.find(b=>[].concat(L.clue).includes(b.dataset.c));if(x){x.click();use.board=(use.board||0)+1;continue}}q('#sheet [data-a=close]')[0]?.click()}}
    if(mode!=='naive'&&HASRE&&Math.random()<(mode==='random'?.05:.5)){const rb=go('file','[data-a=recheck]')[0];if(rb){rb.click();use.re=(use.re||0)+1;continue}}
    if(S6&&(mode==='smart'||mode==='hint')){const f=CASE.foe(S),k=f.next||(S.day===1?CASE.firstMove(S):null);
      if(k&&CASE.readOf(S)>=2&&!CASE.moves[k].pre(S)&&Math.random()<.7){let x=null;if(PRE6[k])x=go('dorm',`[data-a=act][data-id=${PRE6[k]}]`)[0];
        else if(k==='study')x=go('dorm','[data-a=ins][data-id=study]')[0];else if(k==='hunt')x=go('dorm','[data-a=ins][data-id=lockers]')[0];
        if(x){x.click();use.pre=(use.pre||0)+1;continue}}}
    if(S7&&mode!=='naive'){const sm=mode!=='random',A=id=>{const x=go('dorm',`[data-a=act][data-id=${id}]`)[0];if(x){x.click();use[id]=(use[id]||0)+1;return true}};
      const at=S.day+':'+S.slot;if(planAt!==at&&(sm||Math.random()<.15)){planAt=at;plan7(S,mode);use.board++}
      if(sm){if(A('maiturn'))continue;if(A('payrider'))continue;if(Math.random()<.5&&A('feed'))continue;
        // ซ้อมบ้างช่วงวันที่ 3–5 ขั้นที่มีคนทำแล้วแต่ยังไม่ได้ซ้อม
        if(S.day>=3&&Math.random()<.15){const X=CASE.plan,k=X.RUN.find(k=>{const p=X.O(S).steps[k];return p.w&&X.inTeam(S,p.w)&&!X.O(S).rh[k]});
          if(k&&go('dorm','[data-a=sheet][data-s=plan]')[0]){q('[data-a=sheet][data-s=plan]')[0].click();q(`#sheet [data-a=kx][data-k=step][data-st=${k}]`)[0]?.click();const rb=q(`#sheet [data-a=kx][data-k=rh][data-st=${k}]`)[0];
            if(rb){rb.click();use.rh=(use.rh||0)+1;continue}q('#sheet button[data-a=close]')[0]?.click()}}}}
    // ตอนที่ 8: อ่านสมุดเวรเมื่อหน้าเปิด (smart/hint บ่อยกว่า naive) อ่านซ้ำบ้าง ปักหมุดบนกระดาน smart เดาวันและที่ถูกราวเจ็ดในสิบ random สุ่ม
    if(S8){const sm=mode==='smart'||mode==='hint',X=CASE.tl,A=sel=>{const x=go('dorm',sel)[0];if(x){x.click();return true}};
      const ac=go('dorm','[data-a=act]'),logs=ac.filter(b=>/^log/.test(b.dataset.id)),res=ac.filter(b=>/^re/.test(b.dataset.id));
      // ยายแก้วอยู่โรงพยาบาล (แถบบนสุดขึ้นสีเตือน): smart/hint ไปหายายก่อน
      if(sm&&S.flags.kaewSick&&!S.flags.kaewHeard&&Math.random()<.7){const kb=go('people','[data-a=talk][data-w=kaew]')[0];if(kb){kb.click();continue}}
      // ป้ายตอนจบดีบอกว่าต้องให้ยายกับป้าตกลงเรื่องหอ: smart/hint กลับไปหายายแก้วกับป้าแรมเมื่อยังไม่ได้คำตอบ
      // ห้องแฟ้มบอกว่า “ยังไม่มีลายมือใครให้เทียบกับช่องพยาน”: smart/hint ไปหาทนายวีระ
      if(sm&&(S.place.archive||0)>=1&&!['wiraPen','p12pen','buyerCo'].some(c=>S.clues.includes(c))&&Math.random()<.6){const kb=go('people','[data-a=talk][data-w=wira]')[0];if(kb){kb.click();continue}}
      if(sm&&S.flags.kaewHeard&&!S.flags.kaewLease&&S.trust>=55&&Math.random()<.5){const kb=go('people','[data-a=talk][data-w=kaew]')[0];if(kb){kb.click();continue}}
      if(sm&&!S.flags.auntYes&&S.trust>=45&&['raemLetter','p15raem','p15talk'].some(c=>S.clues.includes(c))&&Math.random()<.5){const kb=go('people','[data-a=talk][data-w=raem]')[0];if(kb){kb.click();continue}}
      if(logs.length&&Math.random()<(sm?.6:mode==='naive'?.3:.2)){R(logs).click();use.log=(use.log||0)+1;continue}
      if(res.length&&Math.random()<(sm?.15:mode==='random'?.05:0)){R(res).click();use.re=(use.re||0)+1;continue}
      if(mode!=='naive'&&S.slot<3&&Math.random()<(sm?.6:.1)){const op=X.PINS.filter(x=>X.pinOpen(S,x));
        if(op.length&&go('dorm','[data-a=sheet][data-s=tl]')[0]){q('[data-a=sheet][data-s=tl]')[0].click();const x=R(op),D=['3','12','13','14','15','16','17','20'],AT=['clinic','archive','bank','store','oldoff','stairw','station'];
          const d=sm&&Math.random()<.9?x.d:R(D),at=sm&&Math.random()<.9?x.at:R(AT);
          q(`#sheet [data-a=kx][data-k=sd][data-p=${x.id}][data-v="${d}"]`)[0]?.click();q(`#sheet [data-a=kx][data-k=sa][data-p=${x.id}][data-v=${at}]`)[0]?.click();
          const pb=q(`#sheet [data-a=kx][data-k=pin][data-p=${x.id}]`)[0];if(pb){pb.click();use.board++;if(document.querySelector('#sheet.on'))q('#sheet button[data-a=close]')[0]?.click();continue}
          q('#sheet button[data-a=close]')[0]?.click()}}}
    // ตอนที่ 9: โต๊ะจดหมาย smart/hint จับคู่ส่วนที่มีของคู่กัน (ถูกเก้าในสิบ) random สุ่มบ้าง · ถอดรหัสเมื่อมีจดหมายใหม่ · ถอดสายบนดาดฟ้า ส่งแฟ้มให้สารวัตรเมื่อสงสัยสูง ซ้อมลงบันได
    if(S9&&mode!=='naive'){const sm=mode!=='random',X=CASE.cc,c9=X.CC(S),A=id=>{const x=go('dorm',`[data-a=act][data-id=${id}]`)[0];if(x){x.click();use[id]=(use[id]||0)+1;return true}};
      if(deskD!==S.day){deskD=S.day;desk9=0}
      const op=X.DP.filter(x=>X.hasL(S,x.L)&&!c9.desk[x.id]&&x.ok.some(k=>S.clues.includes(k)));
      if(op.length&&desk9<3&&S.slot<2&&Math.random()<(sm?.7:.08)&&go('dorm','[data-a=sheet][data-s=desk]')[0]){desk9++;const x=R(op),dk=S.clues.filter(k=>CASE.C[k].dk);
        const v=sm&&Math.random()<.9?x.ok.find(k=>S.clues.includes(k)):R(dk);q('[data-a=sheet][data-s=desk]')[0].click();q(`#sheet [data-a=kx][data-k=dp][data-p="${x.id}"]`)[0]?.click();
        const lb=q(`#sheet [data-a=kx][data-k=dl][data-p="${x.id}"][data-v=${v}]`)[0];if(lb){lb.click();use.chain=(use.chain||0)+1;q('#sheet button[data-a=close]')[0]?.click();continue}q('#sheet button[data-a=close]')[0]?.click()}
      if(sm){if(A('defuse'))continue;if(c9.sus>=45&&A('share'))continue;if(S.day>=5&&S.trust>=40&&Math.random()<.4&&A('marshal'))continue;
        const cp=go('dorm','[data-a=act]').filter(b=>/^cip/.test(b.dataset.id));if(cp.length&&Math.random()<.6){R(cp).click();use.memo++;continue}}}
    // ตอนที่ 10: โทรศัพท์ กระดานฝ่ายจำเลย ซ้อมพยาน และไปขอโทษ ผ่านแผ่นในแท็บหอพัก (ไม่ใช้เวลา ยกเว้นซ้อมกับขอโทษ)
    // smart/hint อ่านป้ายบนปุ่มโทรศัพท์ (ยืนข้างคุณกี่แต้ม ได้ครบหรือไม่) แล้วขอเฉพาะสายที่ได้ผล วางกระดานตามคำบนกระดาน: ข้อที่ทำจริงยอมรับ ข้อที่ไม่ได้ทำปฏิเสธ
    // naive เปิดโทรศัพท์บ้างแบบสุ่ม ไม่ค่อยเปิดกระดาน · random กดปุ่มในแผ่นแบบสุ่ม
    if(S10&&S.phase==='play'){const sm=mode==='smart'||mode==='hint',X=CASE.cc,c10=X.CC(S),sheet=k=>{const b=go('dorm',`[data-a=sheet][data-s=${k}]`)[0];if(!b)return false;b.click();return !!document.querySelector('#sheet.on')},close=()=>q('#sheet button[data-a=close]')[0]?.click();
      const kd=S.day+':'+S.slot;
      if(c10._bot!==kd&&(sm||Math.random()<(mode==='naive'?.35:.3))){c10._bot=kd;
        if(sheet('ph')){const bs=q('#sheet [data-a=kx][data-k=ph]');const good=bs.filter(b=>/ได้ครบ|มาช้า/.test(lb2(b)));let n=0;
          const pickB=sm?good.sort((a,b)=>(a.dataset.v==='sig'?-1:0)-(b.dataset.v==='sig'?-1:0)):bs;
          for(const b of pickB){if(n>=2)break;if(!sm&&Math.random()<.5)continue;const x=q(`#sheet [data-a=kx][data-k=ph][data-v=${b.dataset.v}]`)[0];if(x){x.click();n++;use.pm++}}
          if(sm){const pp=q('#sheet [data-a=kx][data-k=phprep]')[0];if(pp)pp.click()}close()}
        if((sm||mode==='random'&&Math.random()<.3)&&sheet('dfb')){for(const k of X.KS){const ct=X.CT[k];
            const ws=ct.wits.slice().sort((a,b)=>(c10.lo[b]??50)-(c10.lo[a]??50)),w=mode==='random'?R(ct.wits):ws[0];q(`#sheet [data-a=kx][data-k=bw][data-p=${k}][data-v=${w}]`)[0]?.click();
            const e=ct.ev.find(x=>S.clues.includes(x));if(e)q(`#sheet [data-a=kx][data-k=be][data-p=${k}][data-v=${e}]`)[0]?.click();
            const st=mode==='random'?R(['own','deny']):['k1','k2','k3'].includes(k)||X.conOn(S,k,0)?'own':'deny';q(`#sheet [data-a=kx][data-k=bs][data-p=${k}][data-v=${st}]`)[0]?.click()}
          use.board++;
          if(sm&&S.day>=2&&Math.random()<.6){const pr=q('#sheet [data-a=kx][data-k=prep]')[0];if(pr){pr.click();use.rh=(use.rh||0)+1;continue}}
          close()}
        if(sm&&!X.cust(S)&&S.money>=600&&Math.random()<.5&&X.KS.some(k=>!X.CT[k].wits.some(w=>X.willT(S,w)))&&sheet('ppl')){const sb=q('#sheet [data-a=kx][data-k=sorry]').find(b=>X.KS.some(k=>!X.CT[k].wits.some(w=>X.willT(S,w))&&X.CT[k].wits.includes(b.dataset.v)));if(sb){sb.click();use.fix++;continue}close()}}}
    if(S12&&mode!=='naive'&&S.phase==='play'&&S.slot<3&&pact12(S,mode)){use.board=(use.board||0)+1;continue}
    if(S13&&S.phase==='play'&&S.slot<3&&pact13(S,mode)){use.board=(use.board||0)+1;continue}
    if(S15&&S.phase==='play'&&S.slot<3&&posts15(S,mode)){use.board=(use.board||0)+1;continue}
    if(S16&&S.phase==='play'&&S.slot<3&&book16(S,mode)){use.board=(use.board||0)+1;continue}
    // ตอนที่ 13: ปุ่มไปหาอุ้มไม่ใช้เวลา smart/hint กดเมื่อเห็น (ส่วนใหญ่)
    if(S13&&S.phase==='play'&&(mode==='smart'||mode==='hint')&&Math.random()<.5){const x=go('dorm','[data-a=act][data-id=tellAum]')[0];if(x){x.click();use.tell=(use.tell||0)+1;continue}}
    if(S18&&S.phase==='play'){if(script18(S,mode)){use.board=(use.board||0)+1;continue}
      if(mode==='smart'||mode==='hint'){const ac=id=>{const x=go('dorm',`[data-a=act][data-id=${id}]`)[0];if(x&&!x.disabled){x.click();use.memo++;return true}};
        if(S.cond<40&&Math.random()<.7&&(ac('med')||ac('food')))continue;if(S.heat>=62&&Math.random()<.7&&(ac('keep')||ac('queue')))continue;
        if(Math.random()<(S.hr>=20?.35:.12)&&ac('cop'))continue;if(S.trust<34&&Math.random()<.7&&(ac('queue')||ac('coffee')))continue;if(Math.random()<.06&&ac('queue'))continue}
      else if(mode==='naive'&&Math.random()<.12){const x=go('dorm','[data-a=act]').filter(b=>!b.disabled);if(x.length){R(x).click();use.memo++;continue}}}
    if(S29&&S.phase==='play'){const u=(S.w3||{}).u||{},me=CASE.me(S),left=['a','b','c'].filter(w=>w!==me&&!u[w]),any=['a','b','c'].filter(w=>w!==me);
      // การ์ดบอกว่าชั่วโมงนี้ใครลงมือแล้ว: คนเก่งผลัดให้ครบ คนอื่นสลับตามใจ
      if(left.length&&Math.random()<(mode==='smart'?.6:mode==='hint'?.45:.12)){if(sw29(R(left)))continue}else if(Math.random()<.10&&sw29(R(any)))continue;
      if(three29(S,mode)){use.board=(use.board||0)+1;continue}if(list29(S,mode)){use.list=(use.list||0)+1;continue}
      if(mode==='smart'||mode==='hint'){const ac=id=>{const x=go('dorm',`[data-a=act][data-id=${id}]`)[0];if(x&&!x.disabled){x.click();use.memo++;return true}},sm=mode==='smart';
        if(S.heat>=46&&Math.random()<.7&&ac('calm'))continue;if(S.cond<34&&Math.random()<.7&&ac('nap'))continue;if(S.trust<32&&Math.random()<.7&&(ac('help')||ac('ginger')))continue;
        // รายการกับโต๊ะบอกว่าขาดอะไร อยู่กับใคร: คนเก่งไปหาตามนั้นเป็นส่วนใหญ่
        if(!NOFOCUS&&Math.random()<(sm?.62:.4)){const n=k=>!S.clues.includes(k),W29={ownRule:['a','shop'],proxyRule:['a','shop'],buyerMsg:['a','shop'],oteTape:['a',0,'ote'],farList:['a',0,'ote'],sriReady:['a',0,'sri'],followSri:['a','line'],phumRule:['a',0,'phum'],stairs29:['a','old'],dormList46:['b','board'],radio52:['b',0,'mild'],panRescue:['b',0,'lungpan'],duckVan:['b','van'],nightShift:['b','van'],dogTape:['c','queue'],feeCall:['c','queue'],page12:['c',0,'may'],fakeMsg:['c','pantry'],slowVoice:['c','pantry'],diwJob:['b',0,'diw'],noCash:['b','env'],nineBooks:['a','shelf'],deadTriple:['c',0,'may'],askOwn:['a',0,'boon']},need=[['diwJob'],['noCash','zeroAcct'],['nineBooks','deadTriple'],['sriReady']].filter(a=>!a.some(c=>S.clues.includes(c))).map(a=>a[0]);
          const gq=CASE.GR.filter(g=>g.id!=='nine'&&!(g.id in (S.gp||{}))&&!(g.to!=null&&(S.hr||0)>=g.to-2)).flatMap(g=>g.q),tq=['oteTape','buyerMsg','dogTape','followSri','phumRule','panRescue','farList','radio52','fakeMsg','slowVoice','ownRule'];
          const L=((S.hr||0)>=16&&need.length&&Math.random()<.5?need:[...gq,...tq]).filter(k=>n(k)&&W29[k]);if(L.length){const [w,pl,who]=W29[R(L)];if(CASE.me(S)!==w)sw29(w);const x=pl?go('dorm',`[data-a=ins][data-id=${pl}]`)[0]:go('people',`[data-a=talk][data-w=${who}]`)[0];if(x&&!x.disabled){x.click();use[pl?'ins':'talk']++;continue}}
          else{const H=[['a','shelf'],['b','env'],['b',0,'diw'],['a',0,'boon'],['a',0,'sri'],['a',0,'phum'],['b','board'],['c','queue'],['c','bank'],['a','line']],[w,pl,who]=R(H);if(CASE.me(S)!==w)sw29(w);const x=pl?go('dorm',`[data-a=ins][data-id=${pl}]`)[0]:go('people',`[data-a=talk][data-w=${who}]`)[0];if(x&&!x.disabled){x.click();use[pl?'ins':'talk']++;continue}}}
        if(!S.flags.otesafe&&CASE.me(S)==='a'&&Math.random()<(sm?.12:.06)){const x=go('people','[data-a=talk][data-w=ote]')[0];if(x&&!x.disabled){x.click();use.talk++;continue}}}
      else if(mode==='naive'&&Math.random()<.10){const x=go('dorm','[data-a=act]').filter(b=>!b.disabled);if(x.length){R(x).click();use.memo++;continue}}}
    if(S28&&S.phase==='play'){if(count28(S,mode)){use.board=(use.board||0)+1;continue}
      if(mode==='smart'||mode==='hint'){const ac=id=>{const x=go('dorm',`[data-a=act][data-id=${id}]`)[0];if(x&&!x.disabled){x.click();use.memo++;return true}},sm=mode==='smart',n=k=>!S.clues.includes(k),sel=x=>x[0]==='dorm'?`[data-a=ins][data-id=${x[1]}]`:`[data-a=talk][data-w=${x[1]}]`;
        const go28=L=>{L=L.map(x=>{const b=go(x[0],sel(x))[0];return b&&!b.disabled&&x}).filter(Boolean);if(!L.length)return false;const x=R(L),b=go(x[0],sel(x))[0];if(!b||b.disabled)return false;b.click();use[x[0]==='dorm'?'ins':'talk']++;return true};
        if(S.heat>=(S.flags.open?68:46)&&Math.random()<.7&&ac('song'))continue;if(S.cond<34&&Math.random()<.7&&ac('chairs'))continue;if(Math.random()<.5&&(ac('open')||ac('sign')))continue;if(S.trust<32&&Math.random()<.7&&(ac('help')||ac('rice')))continue;
        if(Math.random()<(sm?.45:.3)&&(ac('trash')||ac('oldkey')||ac('plug')))continue;
        if(!NOFOCUS&&S.hr<24&&Math.random()<(sm?.4:.22)&&go28(S.hr<12?[['dorm','post']]:S.hr<18?[['dorm','forge']]:[['dorm','room']]))continue;
        if(!NOFOCUS&&!CASE.all(S)&&Math.random()<(sm?.4:.22)){const L=[];if(n('potBook'))L.push(['dorm','forge']);if(n('mukTray'))L.push(['people','muk']);if(n('trayIn'))L.push(['dorm','front'],['people','phum']);if(n('lot2000'))L.push(['dorm','press'],['people','riang']);if(n('shelfBow'))L.push(['dorm','shelf']);if(n('sortHouse'))L.push(['dorm','home']);if(!n('inBooks'))L.push(['dorm','shelf']);if(go28(L))continue}
        if(!NOFOCUS&&!S.flags.called&&Math.random()<(sm?.2:.1)&&go28([['people','ote']]))continue}
      else if(mode==='naive'&&Math.random()<.12){const x=go('dorm','[data-a=act]').filter(b=>!b.disabled);if(x.length){R(x).click();use.memo++;continue}}}
    if(S27&&S.phase==='play'){if(paper27(S,mode)){use.board=(use.board||0)+1;continue}
      if(mode==='smart'||mode==='hint'){const ac=id=>{const x=go('dorm',`[data-a=act][data-id=${id}]`)[0];if(x&&!x.disabled){x.click();use.memo++;return true}},sm=mode==='smart',n=k=>!S.clues.includes(k),sel=x=>x[0]==='dorm'?`[data-a=ins][data-id=${x[1]}]`:`[data-a=talk][data-w=${x[1]}]`;
        const go27=L=>{L=L.map(x=>{const b=go(x[0],sel(x))[0];return b&&!b.disabled&&x}).filter(Boolean);if(!L.length)return false;const x=R(L),b=go(x[0],sel(x))[0];if(!b||b.disabled)return false;b.click();use[x[0]==='dorm'?'ins':'talk']++;return true};
        // การ์ดบอกว่าที่ไหนปิดเมื่อไร กระดาษเหลือเท่าไร: คนเก่งทำตาม
        if(S.heat>=(S.flags.open?68:46)&&Math.random()<.7&&ac('song'))continue;if(S.cond<34&&Math.random()<.7&&ac('gel'))continue;if(Math.random()<.5&&ac('open'))continue;if(S.trust<32&&Math.random()<.7&&(ac('help')||ac('rice')))continue;
        if(Math.random()<(sm?.45:.3)&&(ac('cups')||ac('ledger')||ac('dawn')))continue;
        if(!NOFOCUS&&S.hr<20&&Math.random()<(sm?.4:.22)&&go27(S.hr<12?[['dorm','tea']]:[['dorm','gold']]))continue;
        if(!NOFOCUS&&!CASE.all(S)&&Math.random()<(sm?.4:.22)){const L=[];if(n('fade4'))L.push(['dorm','table']);if(n('tape40'))L.push(['dorm','seat']);if(n('redHoles'))L.push(['dorm','file']);[['riangArm','riang'],['lengDoor','leng'],['chainAll','prajak'],['phumTorch','phum']].forEach(([c,w])=>{if(!n('tape40')&&n(c))L.push(['people',w])});if(go27(L))continue}
        if(!NOFOCUS&&!S.flags.given&&(!n('milkInk')||!n('thumbInk'))&&Math.random()<(sm?.25:.12)&&go27([['people','wan']]))continue}
      else if(mode==='naive'&&Math.random()<.12){const x=go('dorm','[data-a=act]').filter(b=>!b.disabled);if(x.length){R(x).click();use.memo++;continue}}}
    if(S30&&S.phase==='play'){if(ask30(S,mode)||cars30(S,mode)||scale31(S,mode)||dark32(S,mode)||roll33(S,mode)||takes34(S,mode)||split35(S,mode)||duo36(S,mode)){use.board=(use.board||0)+1;continue}
      const ac=id=>{const x=go('dorm',`[data-a=act][data-id=${id}]`)[0];if(x&&!x.disabled){x.click();use.memo++;return true}},sm=mode==='smart'||mode==='hint';
      if(sm){if(S.heat>=48&&Math.random()<.65&&ac('hush'))continue;if(S.cond<36&&Math.random()<.65&&ac('milk'))continue;if(S.trust<40&&Math.random()<.6&&ac('help'))continue;if(S.heat>=78&&Math.random()<.4&&ac('treat'))continue;if(Math.random()<.45&&ac('open'))continue;
        if(Math.random()<(mode==='smart'?.5:.35)&&(ac('lamp')||ac('call27')||ac('call35')||ac('resc')||ac('call36')||ac('call37')||ac('call'+CASE.id.slice(1))||ac('beat')||ac('ring')||ac('callcut')||ac('tapeA')||ac('callmom')||ac('armpic')||ac('sign')||ac('tapeB')||ac('recall')||ac('callbox')||ac('callton')||ac('body')||ac('callbag')||ac('callsayut')||ac('callkee')||ac('callwash')||ac('calljo')||ac('callprang')))continue;
        if(S36&&S.phase==='play'&&CASE.knockOn(S)&&Math.random()<.45){const b=(Math.random()<.5&&!S.clues.includes('brick')?go('dorm','[data-a=ins][data-id=base]'):go('people','[data-a=talk][data-w=tasud]'))[0];if(b&&!b.disabled){b.click();use.ins++;continue}}
        if(!NOFOCUS&&S.hr<6&&Math.random()<.4){const b=go('dorm',S38?'[data-a=ins][data-id='+CASE.PARTS[0][2][0]+']':S37?'[data-a=ins][data-id=kit]':S36?'[data-a=ins][data-id=curtain]':S35?'[data-a=ins][data-id=front]':S33?'[data-a=ins][data-id=seat21]':S32?'[data-a=ins][data-id=table]':S31?'[data-a=ins][data-id=coffin]':'[data-a=ins][data-id=berth]')[0];if(b&&!b.disabled){b.click();use.ins++;continue}}}
      else if(mode==='naive'){if(S.heat>=60&&Math.random()<.4&&ac('hush'))continue;if(S.cond<34&&Math.random()<.4&&ac('milk'))continue;if(Math.random()<.14){const x=go('dorm','[data-a=act]').filter(b=>!b.disabled);if(x.length){R(x).click();use.memo++;continue}}}
      if(next30(S,mode)){use.nx=(use.nx||0)+1;continue}}
    if(S26&&S.phase==='play'){if(sound26(S,mode)){use.board=(use.board||0)+1;continue}
      // กริ่งใช้ได้ก่อนสายเก่าถูกปิด (การ์ดบอกเวลาไว้): คนเก่งที่ของครบแล้วยื่นก่อนนั้นบ้าง ไม่รอเส้นตาย
      if((mode==='smart'||mode==='hint')&&S.hr>=26&&S.hr<33&&CASE.one(S)&&S.clues.includes('bellPanel')&&CASE.cnt(S,'boss')>=CASE.need.boss&&CASE.cnt(S,'hand')>=CASE.need.hand&&Math.random()<.3&&conclude(CASE.cnt(S,'boss'),CASE.cnt(S,'hand')))continue;
      if(mode==='smart'||mode==='hint'){const ac=id=>{const x=go('dorm',`[data-a=act][data-id=${id}]`)[0];if(x&&!x.disabled){x.click();use.memo++;return true}},sm=mode==='smart',n=k=>!S.clues.includes(k),sel=x=>x[0]==='dorm'?`[data-a=ins][data-id=${x[1]}]`:`[data-a=talk][data-w=${x[1]}]`;
        const go26=L=>{L=L.map(x=>{const b=go(x[0],sel(x))[0];return b&&!b.disabled&&x}).filter(Boolean);if(!L.length)return false;const x=R(L),b=go(x[0],sel(x))[0];if(!b||b.disabled)return false;b.click();use[x[0]==='dorm'?'ins':'talk']++;return true};
        // การ์ดบอกว่าที่ไหนปิดเมื่อไร กุญแจชุมสายหายเมื่อไร แบตเหลือเท่าไร: คนเก่งทำตาม
        if(S.heat>=(S.flags.open||!n('live371')?72:48)&&Math.random()<.7&&ac('song'))continue;if(S.cond<34&&Math.random()<.7&&ac('stop'))continue;if(Math.random()<.5&&ac('open'))continue;if(S.trust<32&&Math.random()<.7&&(ac('help')||ac('rice')))continue;
        if(Math.random()<(sm?.45:.3)&&(ac('pics')||ac('roofkey')||ac('trash')||ac('callreal')||ac('num')||ac('tape')||ac('hat')))continue;
        if(!NOFOCUS&&S.hr<16&&Math.random()<(sm?.45:.25)&&go26([['dorm','shaft'],['dorm','roof']]))continue;
        if(!NOFOCUS&&!CASE.one(S)&&Math.random()<(sm?.35:.2)){const L=[];if(n('pumpHum'))L.push(['dorm','roof']);if(n('zincRain'))L.push(['dorm','hall']);if(n('liftFour'))L.push(['dorm','guard']);if(n('tapWall'))L.push(['people','lamun'],['people','mild']);if(!n('roomFour')&&n('tape9'))L.push(['people','sadap']);if(!n('roomFour')&&n('key404'))L.push(['dorm','office']);if(go26(L))continue}
        if(!NOFOCUS&&!n('roomFour')&&n('nest404')&&Math.random()<(sm?.5:.3)&&go26([['dorm','r404']]))continue;
        if(!NOFOCUS&&(n('photoNum')||!n('roomFour')&&n('bellPanel'))&&Math.random()<(sm?.3:.18)&&go26([['dorm','desk']]))continue;
        if(!NOFOCUS&&S.hr>=8&&CASE.cnt(S,'hand')<CASE.need.hand&&Math.random()<(sm?.3:.18)&&go26([['dorm','hall'],['people','bas'],['people','pamaew'],['people','lungpan'],['people','lamun']]))continue;
        if(!NOFOCUS&&S.hr>=8&&CASE.cnt(S,'boss')<CASE.need.boss&&Math.random()<(sm?.35:.2)&&go26([['dorm','exch'],['dorm','office'],['dorm','desk'],['dorm','guard'],['people','v1'],['people','sadap']]))continue;
        if(Math.random()<.08&&ac('help'))continue}
      else if(mode==='naive'&&Math.random()<.12){const x=go('dorm','[data-a=act]').filter(b=>!b.disabled);if(x.length){R(x).click();use.memo++;continue}}}
    if(S25&&S.phase==='play'){if(party25(S,mode)){use.board=(use.board||0)+1;continue}
      if(mode==='smart'||mode==='hint'){const ac=id=>{const x=go('dorm',`[data-a=act][data-id=${id}]`)[0];if(x&&!x.disabled){x.click();use.memo++;return true}},sm=mode==='smart',n=k=>!S.clues.includes(k),sel=x=>x[0]==='dorm'?`[data-a=ins][data-id=${x[1]}]`:`[data-a=talk][data-w=${x[1]}]`;
        const go25=L=>{L=L.map(x=>{const b=go(x[0],sel(x))[0];return b&&!b.disabled&&x}).filter(Boolean);if(!L.length)return false;const x=R(L),b=go(x[0],sel(x))[0];if(!b||b.disabled)return false;b.click();use[x[0]==='dorm'?'ins':'talk']++;return true};
        // การ์ดบอกว่าแก้ว เก้าอี้ เวที จะถูกเก็บเมื่อไร โซ่คล้องโรงพิมพ์เมื่อไร: คนเก่งทำตาม
        if(S.heat>=(S.flags.open||!n('lastSheet')?72:48)&&Math.random()<.7&&ac('song'))continue;if(S.cond<34&&Math.random()<.7&&ac('stop'))continue;if(Math.random()<.5&&ac('open'))continue;if(S.trust<32&&Math.random()<.7&&(ac('help')||ac('rice')))continue;
        if(Math.random()<(sm?.45:.3)&&(ac('jug')||ac('bag')||ac('truck')||ac('tape')||ac('hat')))continue;
        if(!NOFOCUS&&S.hr<21&&Math.random()<(sm?.45:.25)&&go25([['dorm','kitchen'],['dorm','seat'],['dorm','stage']]))continue;
        if(!NOFOCUS&&!CASE.one(S)&&Math.random()<(sm?.35:.2)){const L=[];if(n('phTon')||n('cicada'))L.push(['people','ton']);if(n('phPhum'))L.push(['people','phum']);if(n('phMod'))L.push(['people','mod']);if(n('star41'))L.push(['dorm','gold']);if(n('joinAt')||n('playLog'))L.push(['dorm','sound']);if(n('pondCue'))L.push(['people','pond']);if(go25(L))continue}
        if(!NOFOCUS&&n('lastSheet')&&Math.random()<(sm?.3:.18)&&go25([['dorm','press']]))continue;
        if(!NOFOCUS&&!n('lastSheet')&&!S.flags.read&&Math.random()<(sm?.4:.2)&&go25([['people','riang']]))continue;
        if(!NOFOCUS&&S.hr>=8&&CASE.cnt(S,'hand')<8&&Math.random()<(sm?.3:.18)&&go25([['dorm','office'],['people','eua'],['people','sri'],['people','phum']]))continue;
        if(!NOFOCUS&&S.hr>=8&&CASE.cnt(S,'boss')<11&&Math.random()<(sm?.35:.2)&&go25([['dorm','press'],['dorm','sound'],['dorm','office'],['dorm','evid'],['people','sri'],['people','nuay']]))continue;
        if(Math.random()<.08&&ac('help'))continue}
      else if(mode==='naive'&&Math.random()<.12){const x=go('dorm','[data-a=act]').filter(b=>!b.disabled);if(x.length){R(x).click();use.memo++;continue}}}
    if(S24&&S.phase==='play'){if(light24(S,mode)){use.board=(use.board||0)+1;continue}
      if(mode==='smart'||mode==='hint'){const ac=id=>{const x=go('dorm',`[data-a=act][data-id=${id}]`)[0];if(x&&!x.disabled){x.click();use.memo++;return true}},sm=mode==='smart',n=k=>!S.clues.includes(k);
        const go24=L=>{L=L.map(x=>{const b=go(x[0],x[0]==='dorm'?`[data-a=ins][data-id=${x[1]}]`:`[data-a=talk][data-w=${x[1]}]`)[0];return b&&!b.disabled&&x}).filter(Boolean);if(!L.length)return false;const x=R(L),b=go(x[0],x[0]==='dorm'?`[data-a=ins][data-id=${x[1]}]`:`[data-a=talk][data-w=${x[1]}]`)[0];if(!b||b.disabled)return false;b.click();use[x[0]==='dorm'?'ins':'talk']++;return true};
        // การ์ดบอกเวลาจมของบ้านแต่ละหลัง เชือกกั้น ใบเปล่ายังไม่ได้คืน: คนเก่งทำตาม
        if(Math.random()<.5&&ac('unsign'))continue;if(S.hr<18&&Math.random()<.5&&ac('rope'))continue;if(Math.random()<(sm?.45:.3)&&(ac('net')||ac('kpast')||ac('dawn')||ac('ledger')))continue;
        if(!NOFOCUS&&S.hr<20&&Math.random()<(sm?.45:.25)&&go24([['dorm','h43'],['dorm','hall'],['dorm','h7'],['dorm','kit']]))continue;
        if(!NOFOCUS&&!CASE.one(S)&&CASE.lightOn(S)&&Math.random()<(sm?.35:.2)){const L=[];if(n('klinNight'))L.push(['people','klin']);if(n('loetNight'))L.push(['people','loet']);if(n('wasanNight'))L.push(['people','wasan']);if(n('choeiNight'))L.push(['people','choei']);if(n('mirrorShot'))L.push(['dorm','dark']);if(n('chotLight'))L.push(['people','chot']);if(n('lampOil'))L.push(['dorm','store']);if(go24(L))continue}
        if(!NOFOCUS&&!n('payTen')&&n('page43')&&Math.random()<(sm?.3:.18)&&go24([['dorm',n('payRow')?'front':'evid']]))continue;
        if(!NOFOCUS&&S.hr>=8&&CASE.cnt(S,'hand')<6&&Math.random()<(sm?.3:.18)&&go24([['dorm','kit'],['dorm','h7'],['people','klin'],['people','choei'],['people','tawan']]))continue;
        if(CASE.one(S)&&!CASE.awake(S)&&Math.random()<(sm?.3:.18)&&go24([['dorm','dark'],['people','joi'],['people','klin']]))continue;
        if(!NOFOCUS&&S.hr>=8&&CASE.cnt(S,'boss')<8&&Math.random()<(sm?.35:.2)&&go24([['dorm','r12'],['dorm','store'],['dorm','dark'],['people','joi'],['people','klin'],['people','wasan']]))continue;
        if(S.cond<34&&Math.random()<.7&&ac('dry'))continue;if(S.heat>=(S.hr<18&&!S.flags.rope?46:74)&&Math.random()<.7&&ac('chess'))continue;if(S.trust<32&&Math.random()<.7&&(ac('help')||ac('soup')))continue;if(Math.random()<.08&&ac('help'))continue}
      else if(mode==='naive'&&Math.random()<.12){const x=go('dorm','[data-a=act]').filter(b=>!b.disabled);if(x.length){R(x).click();use.memo++;continue}}}
    if(S23&&S.phase==='play'){if(wall23(S,mode)){use.board=(use.board||0)+1;continue}
      if(mode==='smart'||mode==='hint'){const ac=id=>{const x=go('dorm',`[data-a=act][data-id=${id}]`)[0];if(x&&!x.disabled){x.click();use.memo++;return true}},sm=mode==='smart',n=k=>!S.clues.includes(k);
        const go23=L=>{L=L.map(x=>go(x[0],x[0]==='dorm'?`[data-a=ins][data-id=${x[1]}]`:`[data-a=talk][data-w=${x[1]}]`)[0]&&x).filter(Boolean);if(!L.length)return false;const x=R(L),b=go(x[0],x[0]==='dorm'?`[data-a=ins][data-id=${x[1]}]`:`[data-a=talk][data-w=${x[1]}]`)[0];if(!b||b.disabled)return false;b.click();use[x[0]==='dorm'?'ins':'talk']++;return true};
        // การ์ดเตือนบอกว่านั่งร้านขวาง ใบเปล่ายังไม่ได้คืน อากาศแย่ ปูนใกล้ถึง: คนเก่งทำตาม
        if(Math.random()<.5&&ac('unsign'))continue;if(n('softWall')&&!n('gap12')&&Math.random()<.4&&ac('ekok'))continue;if(Math.random()<(sm?.4:.3)&&(ac('book')||ac('twin')))continue;
        if(!NOFOCUS&&Math.random()<(sm?.3:.18)){const L=[];if(n('outLen'))L.push(['dorm','out']);if(n('inSum'))L.push(['dorm','corr']);if(n('softWall'))L.push(['dorm','r13']);if(!n('softWall')&&(n('firstForm')||n('phone12')))L.push(['dorm','r12']);if(!n('gap12')&&!n('newSoot')&&n('damper'))L.push(['dorm','gen']);if(n('trowelH'))L.push(['people','tawan']);if(go23(L))continue}
        if(!NOFOCUS&&S.hr>=10&&CASE.cnt(S,'hand')<5&&Math.random()<(sm?.3:.18)&&go23([['dorm','r13'],['dorm','tdesk'],['dorm','linen'],['dorm','swit'],['people','theem'],['people','luangsuk']]))continue;
        if(!NOFOCUS&&S.hr>=10&&CASE.cnt(S,'boss')<6&&Math.random()<(sm?.35:.2)&&go23([['dorm','doff'],['dorm','swit'],['dorm','linen'],['dorm','gen'],['people','darani'],['people','klin']]))continue;
        if(S.cond<40&&Math.random()<.7&&ac('fan'))continue;if(S.heat>=(n('softWall')?CASE.SCAF-6:74)&&Math.random()<.7&&ac('stall'))continue;if(S.trust<32&&Math.random()<.7&&(ac('help')||ac('soup')))continue;if(Math.random()<.08&&ac('help'))continue}
      else if(mode==='naive'&&Math.random()<.12){const x=go('dorm','[data-a=act]').filter(b=>!b.disabled);if(x.length){R(x).click();use.memo++;continue}}}
    if(S22&&S.phase==='play'){if(trio22(S,mode)){use.board=(use.board||0)+1;continue}
      if(mode==='smart'||mode==='hint'){const ac=id=>{const x=go('dorm',`[data-a=act][data-id=${id}]`)[0];if(x&&!x.disabled){x.click();use.memo++;return true}},sm=mode==='smart';
        const go22=L=>{L=L.map(x=>go(x[0],x[0]==='dorm'?`[data-a=ins][data-id=${x[1]}]`:`[data-a=talk][data-w=${x[1]}]`)[0]&&x).filter(Boolean);if(!L.length)return false;const x=R(L),b=go(x[0],x[0]==='dorm'?`[data-a=ins][data-id=${x[1]}]`:`[data-a=talk][data-w=${x[1]}]`)[0];if(!b||b.disabled)return false;b.click();use[x[0]==='dorm'?'ins':'talk']++;return true};
        // ปุ่มบอกว่าต่ำกว่า 60 เรื่องจะไม่ปน: คนเก่งฟังตอนที่ยังต่ำ
        if(S.heat<CASE.MIX&&Math.random()<(sm?.45:.3)&&(ac('ek')||ac('el')||ac('ew')||ac('re_klin')||ac('re_loet')||ac('re_wasan')))continue;if(Math.random()<.6&&ac('unsell'))continue;
        if(!NOFOCUS&&Math.random()<(sm?.3:.18)){const n=k=>!S.clues.includes(k),L=[];if(n('wasanSee'))L.push(['people','wasan']);if(n('loetBag')||n('loetUp'))L.push(['people','loet']);if(n('emptyLoop')||n('chalkIn')||n('blankLeft'))L.push(['dorm','bag']);if(n('hallLog')||n('filmHall'))L.push(['dorm','lobby']);if(n('oldTag'))L.push(['dorm','lost']);if(go22(L))continue}
        // การ์ดนับเวลาบอกว่าทางขึ้นโรงเรียนจะขาดตีหนึ่ง
        if(!NOFOCUS&&S.hr>=11&&S.hr<21&&!S.clues.includes('receipt49')&&Math.random()<(sm?.12:.08)&&go22([['dorm','school']]))continue;
        // หน้าสรุปบอกจำนวนหลักฐานแต่ละฝั่ง: ยังไม่ถึงห้าก็ตามฝั่งนั้น
        if(!NOFOCUS&&S.hr>=10&&CASE.cnt(S,'hand')<5&&Math.random()<(sm?.3:.18)&&go22([['dorm','doff'],['dorm','lost'],['people','darani'],['people','theem'],['people','nammon']]))continue;
        if(!NOFOCUS&&S.hr>=10&&CASE.cnt(S,'boss')<5&&Math.random()<(sm?.35:.2)&&go22([['dorm','school'],['dorm','top'],['dorm','lobby'],['people','wasan'],['people','choei'],['people','luangsuk']]))continue;
        if(S.cond<40&&Math.random()<.7&&ac('wax'))continue;if(S.heat>=CASE.MIX-4&&Math.random()<.7&&ac('sit'))continue;if(S.trust<32&&Math.random()<.7&&(ac('help')||ac('soup')))continue;if(Math.random()<.08&&ac('help'))continue}
      else if(mode==='naive'&&Math.random()<.12){const x=go('dorm','[data-a=act]').filter(b=>!b.disabled);if(x.length){R(x).click();use.memo++;continue}}}
    if(S21&&S.phase==='play'){if(eras21(S,mode)){use.board=(use.board||0)+1;continue}
      if(mode==='smart'||mode==='hint'){const ac=id=>{const x=go('dorm',`[data-a=act][data-id=${id}]`)[0];if(x&&!x.disabled){x.click();use.memo++;return true}},sm=mode==='smart';
        if(Math.random()<(sm?.45:.3)&&(ac('ek')||ac('ew')||ac('ec')))continue;if(Math.random()<.6&&ac('unsign'))continue;
        // น้ำขึ้นเร็ว: ของในรถอยู่ไม่กี่ชั่วโมง คนเก่งไปที่รถก่อน · NOFOCUS=1 ปิดเพื่อเทียบ
        // แผ่นและปุ่มบอกว่ายังไม่ได้ฟังใคร: ไปคุยกับคนนั้น หรือหาของที่ใช้ค้านประโยคที่ได้มา
        if(!NOFOCUS&&!S.clues.includes('sixHours')&&Math.random()<(sm?.35:.2)){const L=[['noDrink','people','klin'],['wasanPhoto','people','wasan'],['wasanSay','people','wasan'],['choeiSay','people','choei'],...(CASE.eraOn(S)?[['hook12','dorm','lobby'],['gateBook','dorm','head'],['waterMark','dorm','head']]:[])].filter(x=>!S.clues.includes(x[0])).map(x=>go(x[1],x[1]==='dorm'?`[data-a=ins][data-id=${x[2]}]`:`[data-a=talk][data-w=${x[2]}]`)[0]&&x).filter(Boolean);if(L.length){const x=R(L),b=go(x[1],x[1]==='dorm'?`[data-a=ins][data-id=${x[2]}]`:`[data-a=talk][data-w=${x[2]}]`)[0];if(b&&!b.disabled){b.click();use[x[1]==='dorm'?'ins':'talk']++;continue}}}
        // หน้าสรุปบอกจำนวนหลักฐานของคนสั่ง: ยังไม่ถึงห้าก็ตามเถ้าแก่กับของในตึก
        if(!NOFOCUS&&S.hr>=10&&CASE.cnt(S,'boss')<5&&Math.random()<(sm?.35:.2)){const L=[['dorm','lobby'],['dorm','top'],['dorm','head'],['dorm','gate'],['people','loet'],['people','joi']].map(x=>go(x[0],x[0]==='dorm'?`[data-a=ins][data-id=${x[1]}]`:`[data-a=talk][data-w=${x[1]}]`)[0]&&x).filter(Boolean);if(L.length){const x=R(L),b=go(x[0],x[0]==='dorm'?`[data-a=ins][data-id=${x[1]}]`:`[data-a=talk][data-w=${x[1]}]`)[0];if(b&&!b.disabled){b.click();use[x[0]==='dorm'?'ins':'talk']++;continue}}}
        if(!NOFOCUS&&S.hr>=14&&S.hr<26&&Math.random()<(sm?.4:.25)){const b=go('dorm','[data-a=ins][data-id=car]')[0];if(b&&!b.disabled){b.click();use.ins++;continue}}
        if(S.cond<40&&Math.random()<.7&&ac('bag'))continue;if(S.heat>=64&&Math.random()<.7&&ac('guard'))continue;if(S.trust<32&&Math.random()<.7&&(ac('help')||ac('fish')))continue;if(Math.random()<.08&&ac('help'))continue}
      else if(mode==='naive'&&Math.random()<.12){const x=go('dorm','[data-a=act]').filter(b=>!b.disabled);if(x.length){R(x).click();use.memo++;continue}}}
    if(S20&&S.phase==='play'){if(hold20(S,mode)){use.board=(use.board||0)+1;continue}
      if(mode==='smart'||mode==='hint'){const ac=id=>{const x=go('dorm',`[data-a=act][data-id=${id}]`)[0];if(x&&!x.disabled){x.click();use.memo++;return true}};
        // แผ่นบอกว่ายังขาดคืนไหน: ไปที่เก็บบันทึกของคืนนั้นบ้าง · NOFOCUS=1 ปิดเพื่อเทียบ
        if(!NOFOCUS&&CASE.holdOn(S)&&!S.clues.includes('sixTimes')&&Math.random()<(mode==='smart'?.3:.2)){const L=[['logA','dorm','desk'],['logB','dorm','srv'],['logD','dorm','glass'],['logE','dorm','srv'],['logF','dorm','desk'],['logC','people','bird'],['logA','people','jiab']].filter(x=>!S.clues.includes(x[0]));if(L.length){const x=R(L),b=go(x[1],x[1]==='dorm'?`[data-a=ins][data-id=${x[2]}]`:`[data-a=talk][data-w=${x[2]}]`)[0];if(b){b.click();use[x[1]==='dorm'?'ins':'talk']++;continue}}}
        if(Math.random()<.6&&ac('unsign'))continue;if(Math.random()<.5&&ac('cop'))continue;if(Math.random()<(S.hr>=28?.6:.35)&&ac('hold'))continue;if(S.cond<32&&Math.random()<.7&&(ac('freeze')||ac('queue')))continue;if(S.heat>=66&&Math.random()<.7&&(ac('talkh')||ac('coffee')))continue;
        if(Math.random()<.12&&ac('again'))continue;if(S.trust<30&&Math.random()<.7&&(ac('queue')||ac('coffee')))continue;if(Math.random()<.06&&ac('queue'))continue}
      else if(mode==='naive'&&Math.random()<.12){const x=go('dorm','[data-a=act]').filter(b=>!b.disabled);if(x.length){R(x).click();use.memo++;continue}}}
    if(S19&&S.phase==='play'){if(grid19(S,mode)){use.board=(use.board||0)+1;continue}
      if(mode==='smart'||mode==='hint'){const ac=id=>{const x=go('dorm',`[data-a=act][data-id=${id}]`)[0];if(x&&!x.disabled){x.click();use.memo++;return true}};
        // แผ่นบอกว่าใครยังไม่ถูกขีด: ไปถามเจ้าตัวหรือไปดูที่ของเขาบ้าง · NOFOCUS=1 ปิดเพื่อเทียบ
        if(!NOFOCUS&&CASE.grOn(S)&&Math.random()<(mode==='smart'?.3:.2)){const L={you:['myLog','dorm','desk'],jiab:['jiabClass','people','jiab'],bird:['birdHosp','people','bird'],sasi:['sasiDoor','people','sasi'],sing:['singTruck','people','sing']},O=(S.gr||{}).out||{};let w=Object.keys(L).filter(k=>!O[k]&&!S.clues.includes(L[k][0])).map(k=>L[k]);
          if(!w.length&&!S.clues.includes('onlyOne'))w=[['','dorm','hall'],['','dorm','fan'],['','dorm','orch'],['','people','sing']];if(w.length){const x=R(w),b=go(x[1],x[1]==='dorm'?`[data-a=ins][data-id=${x[2]}]`:`[data-a=talk][data-w=${x[2]}]`)[0];if(b){b.click();use[x[1]==='dorm'?'ins':'talk']++;continue}}}
        if(Math.random()<.6&&ac('unsign'))continue;if(S.cond<36&&Math.random()<.7&&(ac('watch')||ac('blue')))continue;if(S.heat>=62&&Math.random()<.7&&(ac('keep')||ac('queue')))continue;
        if(Math.random()<(S.hr>=20?.35:.12)&&ac('cop'))continue;if(S.hr>=20&&Math.random()<.15&&ac('tap'))continue;if(S.trust<34&&Math.random()<.7&&(ac('queue')||ac('coffee')))continue;if(Math.random()<.06&&ac('queue'))continue}
      else if(mode==='naive'&&Math.random()<.12){const x=go('dorm','[data-a=act]').filter(b=>!b.disabled);if(x.length){R(x).click();use.memo++;continue}}}
    if(S17&&S.phase==='play'){if(tape17(S,mode)){use.board=(use.board||0)+1;continue}
      if(mode==='smart'||mode==='hint'){const ac=id=>{const x=go('dorm',`[data-a=act][data-id=${id}]`)[0];if(x){x.click();use.memo++;return true}};
        if(S.cond<34&&Math.random()<.75&&ac('queue'))continue;if(S.heat>=60&&Math.random()<.75&&ac('cups'))continue;
        if(Math.random()<(S.hr>=20?.3:.1)&&ac('backup'))continue;if(S.trust<32&&ac('coffee'))continue;if(Math.random()<.06&&ac('q1'))continue}
      else if(mode==='naive'&&Math.random()<.12){const x=go('dorm','[data-a=act]');if(x.length){R(x).click();use.memo++;continue}}}
    // ตอนที่ 14: แผ่นสองนาฬิกา แล้วการกระทำในคืน smart/hint ดูค่าบนจอ: เปลี่ยนผ้า นั่งรวมกัน แบ่งน้ำ พาเด็กออก สอดของใต้ม่าน เปิดม่านเมื่อครบ ยื่นก่อนแปดโมงบ้าง
    if(S14&&S.phase==='play'){if(clock14(S,mode)){use.board=(use.board||0)+1;continue}
      // แผ่นบอกว่าใครยังไม่มีบันทึก: smart/hint ไปถามหรือไปดูที่ที่คนนั้นบอกว่าอยู่บ้าง · NOFOCUS=1 ปิดเพื่อเทียบ
      if(!NOFOCUS&&(mode==='smart'||mode==='hint')&&(S.cc||{}).off&&!S.cc.done&&Math.random()<(mode==='smart'?.35:.25)){
        const SRC={mok:['vendMok','people','mok'],wee:['camWee','dorm','ctrl'],tin:['liveTin','people','tin'],bua:['seatBua','dorm','read'],chet:['callChet','people','chet'],fang:['chatFang','people','mild']};
        const want=Object.keys(SRC).filter(w=>!(S.cc.put||{})[w]&&!S.clues.includes(SRC[w][0])).sort(()=>Math.random()-.5);let went=false;
        for(const w of want){const [,tab,id]=SRC[w],b=go(tab,tab==='dorm'?`[data-a=ins][data-id=${id}]`:`[data-a=talk][data-w=${id}]`)[0];if(b){b.click();use[tab==='dorm'?'ins':'talk']++;went=true;break}}if(went)continue}
      const sm=mode==='smart'||mode==='hint',A=id=>{const x=go('dorm',`[data-a=act][data-id=${id}]`)[0];if(x){x.click();use[id]=(use[id]||0)+1;return true}};
      if(sm){if(S.cond<50&&A('cloth'))continue;if(S.heat>=65&&A('sit'))continue;if(S.heat>=50&&S.money>=60&&A('snack'))continue;if(Math.random()<.8&&A('goBoy'))continue;
        if(S.hr>=24&&A('under'))continue;
        const rdy=(S.cc||{}).done&&boss>=6&&hand>=4&&S.flags.boyOut;if(rdy&&A('openGate'))continue}
      else if(mode==='naive'&&Math.random()<.08){const a=R(go('dorm','[data-a=act]').filter(b=>sm||b.dataset.id!=='alarm'||Math.random()<.2));if(a){a.click();use.memo++;continue}}}
    let done=false;
    // นาฬิกาชั่วโมง: นอน แจ้งตำรวจ และไปที่ซ่อนตามแผนที่
    if(CASE.clock){const sm=mode==='smart'||mode==='hint',aw=S.awake||0;
      const rest=k=>{const x=go('dorm',`[data-a=rest][data-k=${k}]`)[0];if(x){x.click();use.rest=(use.rest||0)+1;return true}};
      if(sm&&aw>=22&&rest('full'))continue;if(mode==='naive'&&aw>=32&&rest(Math.random()<.5?'full':'nap'))continue;
      const md=go('dorm','[data-a=act][data-id=mod]')[0];
      if(md&&((sm&&S.hr>=12&&!/เสี่ยง/.test(md.textContent))||(mode==='naive'&&Math.random()<.04)||(mode==='random'&&Math.random()<.03))){md.click();use.mod=(use.mod||0)+1;continue}
      const mb=go('dorm','[data-a=map]')[0];
      if(mb){const M=CASE.map,F=new Set(),direct=[];S.clues.forEach(c=>{const f=M.facts[c];if(f&&M.cand.some(x=>x.id===f))direct.push(f);else if(f)F.add(f)});
        const left=M.cand.filter(x=>!(S.mapTry||[]).includes(x.id)||x.id===M.ok).filter(x=>direct.length?direct.includes(x.id):[...F].every(f=>x.feat.includes(f)));
        const hl=(S.hmax||CASE.clock.hours)-S.hr;let tgt=null;
        if(sm&&(left.length===1||(left.length<=2&&hl<14)||(left.length<=3&&hl<8)))tgt=R(left);
        else if(mode==='naive'&&Math.random()<.15)tgt=R(M.cand.filter(x=>!(S.mapTry||[]).includes(x.id)||x.id===M.ok));
        else if(mode==='random'&&Math.random()<.05)tgt=R(M.cand);
        if(tgt){mb.click();const g=q(`[data-a=mapgo][data-id=${tgt.id}]`)[0];if(g){g.click();use.map=(use.map||0)+1;continue}q('#sheet [data-a=close]')[0]?.click()}}}
    // ตอนที่ 5: ดูแลของกลางศูนย์พักพิงแทนค่าเช่า smart/hint ดูตัวเลขบนแถบ naive กดงานศูนย์บ้างแบบสุ่ม random รวมงานศูนย์ไว้ในกอง
    if(S5&&mode!=='random'){const sm=mode==='smart'||mode==='hint',A=id=>{const x=go('dorm',`[data-a=act][data-id=${id}]`)[0];if(x){x.click();use[id]=(use[id]||0)+1;return true}};
      const st=S.stk,nl=Math.min(2,CASE.days-S.day);
      if(sm){if(A('body'))continue;
        if(S.plan.ration==='full'&&S.day<CASE.days&&(st.food<6*nl||st.water<5*nl)&&A('ration'))continue;
        if(S.plan.ration==='half'&&st.food>=12&&st.water>=10&&A('ration'))continue;
        if(st.water<5&&A('rain'))continue;if(st.food<6&&S.money>=800&&A('buy'))continue;
        if(st.fuel<5&&S.plan.charge&&A('charge'))continue;
        if(!S.flags.readPhone&&S.day>=2&&Math.random()<.3&&A('phone'))continue;
        if(S.trust<50&&st.food>=9&&A('cook'))continue;if(S.cond<42&&S.money>=300&&A('patch'))continue;if(S.heat>=45&&Math.random()<.5&&A('low'))continue}
      else if(Math.random()<.08){const a=R(go('dorm','[data-a=act]'));if(a){a.click();use.memo++;continue}}}
    // กระดานลำดับเหตุการณ์ (ตอนที่ 5): smart/hint วางชิ้นที่เปิดแล้วเมื่อถือหลักฐานที่พิสูจน์ได้ random สุ่มวางบ้าง naive ไม่ใช้
    if(CASE.chain&&mode!=='naive'){const X=CASE.chain,sm=mode!=='random';chT[S.day]=chT[S.day]||0;
      const a=sm?X.acts.find(a=>!S.chain.includes(a.id)&&[].concat(a.from).some(c=>S.clues.includes(c))&&[].concat(a.proof).some(c=>S.clues.includes(c))):(Math.random()<.05?R(X.acts.filter(a=>!S.chain.includes(a.id)&&[].concat(a.from).some(c=>S.clues.includes(c)))):null);
      if(a&&chT[S.day]++<6){const pc=sm?[].concat(a.proof).find(c=>S.clues.includes(c)):R(S.clues),sb=go('file','[data-a=sheet][data-s=chain]')[0];
        if(sb){sb.click();q(`[data-a=chsel][data-id=${a.id}]`)[0]?.click();for(const [k,v] of [['t',sm?[].concat(a.at)[0]:R(X.times)],['w',sm?a.w:R(X.who)],['c',pc]])q(`[data-a=chpick][data-k=${k}][data-v="${v}"]`)[0]?.click();
          const g=q('[data-a=chgo]')[0];if(g){g.click();use.chain=(use.chain||0)+1;continue}q('#sheet [data-a=close]')[0]?.click()}}}
    if(mode==='hint'){const hb=go('people','[data-a=hint]')[0];if(hb&&(S14||S17||S18||S19||S20||S21||S22||S23||S24||S25||S26||S27||S28||S29||S30?!hb.disabled&&S.money>=(typeof CASE.hint.cost==='function'?CASE.hint.cost(S):CASE.hint.cost)+40:S.money>=900&&S.day%2)){hb.click();use.hint++;continue}
      const t=S.flags.hintTo;if(t&&S.day-S.flags.hintDay<=1){const ib=go('dorm',`[data-a=ins][data-id=${t}]`)[0];if(ib){ib.click();use.ins++;continue}
        const tb=go('people',`[data-a=talk][data-w=${t}]`)[0];if(tb){tb.click();continue}}}
    if(mode==='smart'||mode==='hint'){
      const mg=k=>{const x=go('dorm',`[data-k=${k}]`)[0];if(x){x.click();use[k]++;return true}};
      if(S.money<500&&S.trust>32)done=mg('rent');
      else if(S.cond<42&&S.money>=800)done=mg('fix');
      else if(S.trust<46&&S.money>=400)done=mg('meal');
      else if(S.heat>=45&&Math.random()<.5)done=mg('low');
    }
    if(done)continue;
    if((mode==='smart'||mode==='hint')&&Math.random()<ARCP){const ab=go('people','[data-a=arc]')[0];if(ab){ab.click();continue}}
    const t=go('people','[data-a=talk]'),i=go('dorm','[data-a=ins]'),m=q('[data-a=mg]');
    // ตอนที่ 5: smart/hint เห็นป้ายเตือนน้ำบนปุ่มสถานที่ จึงไปที่ที่จะจมก่อน และแบ่งเวลาระหว่างถามคนกับตรวจที่ครึ่งต่อครึ่ง
    // ตอนที่ 8: smart/hint แบ่งครึ่งเหมือนกัน และกลับไปที่ที่ตรวจค้างไว้บ้าง (ปุ่มยังเปิดแปลว่ายังมีของ)
    // ตอนที่ 13: เมื่อถือรายชื่อคนหายแล้วยังตั้งชื่อไม่ได้ ผู้เล่นดูบัตรว่าบรรทัดไหนว่าง แล้วไปตามสามัญสำนึก: สารวัตรอิ่มคนให้รายชื่อ พริมคนที่ยืนดูโต๊ะ (อายุ แผล) ห้องปฏิบัติการ (ส่วนสูง) ท่ารับร่าง (วันที่มา)
    // ขีดครบห้าแล้วกลับไปดูของในออฟฟิศคนก่อน · NOFOCUS=1 ปิดเพื่อเทียบกับการเดินสุ่ม
    if(S13&&!NOFOCUS&&(mode==='smart'||mode==='hint')&&S.clues.includes('missList')&&!(S.cc&&S.cc.name)&&Math.random()<(mode==='smart'?.3:.2)){const c13=x=>S.clues.includes(x),n5=Object.keys((S.cc||{}).out||{}).length;
      const want=[(n5<5&&!(c13('chaiHip')&&c13('pornTall')&&c13('dangDate')))&&['people','talk','w','im'],!(c13('bodyAge')&&c13('bodyScar'))&&['people','talk','w','prim'],!c13('bodyTall')&&['dorm','ins','id','anat'],!c13('arrive')&&['dorm','ins','id','dock'],n5>=5&&['dorm','ins','id','mgr']].filter(Boolean).sort(()=>Math.random()-.5);
      let went=false;for(const [tab,a,k,v] of want){const b=go(tab,`[data-a=${a}][data-${k}=${v}]`)[0];if(b){b.click();use[a]++;went=true;break}}if(went)continue}
    if((S5||S8||S9||S10)&&(mode==='smart'||mode==='hint')&&i.length){const wn=S8||S9||S10?i.filter(b=>(S.place[b.dataset.id]||0)>0):i.filter(b=>/น้ำจะท่วมมิด/.test(b.textContent));const pk=wn.length&&Math.random()<(S8||S9||S10?.4:.7)?R(wn):(!t.length||Math.random()<.5)?R(i):null;
      if(pk){document.querySelector('[data-tab=dorm]').click();q(`[data-a=ins][data-id=${pk.dataset.id}]`)[0]?.click();use.ins++;continue}}
    const ab=mode==='random'?go('people','[data-a=arc]'):[];let pool=mode==='random'?[...t,...i,...m,...ab,...(CASE.clock?go('dorm','[data-a=rest]'):[]),...(S5||S6||S7||S9||S12||S13||S14||S17||S18||S19||S20||S21||S22||S23||S24||S25||S26||S27||S28||S29||S30?go('dorm','[data-a=act]'):[])]:[...t,...i];if(!pool.length)pool=m;if(!pool.length&&CASE.clock)pool=go('dorm','[data-a=rest]');if(!pool.length)pool=go('dorm','[data-a=act]').filter(b=>!b.disabled);if(!pool.length)throw new Error('ค้าง ไม่มีอะไรให้ทำ hr '+S.hr+' '+S.clues.join(' '));
    // ตอนที่ 7: smart/hint อ่านกระดาน (บทบาทที่ยังว่างบอก “ยังไม่ได้ชวน...”) จึงเลือกคุยกับคนที่ลงบทบาทนั้นได้บ่อยขึ้น
    if(S7&&(mode==='smart'||mode==='hint')&&t.length&&Math.random()<.5){const X=CASE.plan,o=X.O(S),want=Object.keys(X.ROLE).filter(r=>!o.team[r]||!X.inTeam(S,o.team[r])).flatMap(r=>X.CAND[r].filter(w=>!X.JOIN[w](S)));
      if(CASE.cnt(S,'hand')>=2&&!S.flags.maiExposed)want.push('mai');const tw=t.filter(b=>want.includes(b.dataset.w));if(tw.length){const b=R(tw);document.querySelector('[data-tab=people]').click();q(`[data-a=talk][data-w=${b.dataset.w}]`)[0].click();continue}}
    const c=R(pool);
    if(c.dataset.a==='arc'){document.querySelector('[data-tab=people]').click();q(`[data-a=arc][data-w=${c.dataset.w}]`)[0]?.click()}
    else if(c.dataset.a==='talk'){document.querySelector('[data-tab=people]').click();q(`[data-a=talk][data-w=${c.dataset.w}]`)[0].click()}
    else if(c.dataset.a==='act'){document.querySelector('[data-tab=dorm]').click();q(`[data-a=act][data-id=${c.dataset.id}]`)[0]?.click();use.memo++}
    else if(c.dataset.a==='rest'){document.querySelector('[data-tab=dorm]').click();q(`[data-a=rest][data-k=${c.dataset.k}]`)[0]?.click()}
    else{document.querySelector('[data-tab=dorm]').click();const x=c.dataset.a==='ins'?q(`[data-a=ins][data-id=${c.dataset.id}]`)[0]:q(`[data-a=mg][data-k=${c.dataset.k}]`)[0];x.click();use[c.dataset.a==='ins'?'ins':c.dataset.k]++}
   }
   S=__game.S;out.push({cl30:S30?S.clues.slice():[],ak30:S30?CASE.ask.filter(q=>((S.ask||{})[q.id]||{}).ok).length:0,am30:S30?CASE.ask.reduce((a,q)=>a+(((S.ask||{})[q.id]||{}).miss||0),0):0,or30:S30&&S.clues.includes(S38?'two'+CASE.id.slice(1):S37?'one37':S36?'one36':S35?'split':S34?'swap':S33?'proxy':S32?'split2':S31?'swap':'order')?1:0,pc30:S30&&(S36||S37||S38?S.flags.saved:S.clues.includes(S35?'envelope':S34?'morgueBook':S33?'ledger':S32?'noBurn':S31?'bag36':'parcel'))?1:0,se30:S31&&S.clues.includes('saidEmpty')?1:0,mo30:S30&&(S38?S.flags['call'+CASE.id.slice(1)]:S37?S.flags.call37:S36?S.flags.call36:S35?S.flags.call35:S33||S34?S.flags.call27:S32?S.flags.lamp:S31?S.flags.sign:S.flags.mom)?1:0,nn30:S30?(S.sub||{}).n||0:0,sb29:S29?{...S.sub,hr:S.hr,ph:S.after,c:S.clues.filter(c=>['diwJob','sriHus','sriReady','noCash','zeroAcct','deadTriple','nineBooks','ownRule','askOwn'].includes(c)).join('.')}:0,pp29:S29?['sameRoom','chain','plain'].map(c=>+S.clues.includes(c)).join(''):'',ms29:S29&&S.th?S.th.miss||0:0,bk29:S29?CASE.bk(S):0,ot29:S29&&S.flags.otesafe?1:0,rd29:S29&&S.flags.read?1:0,nn29:S29?(S.sub||{}).n||0:0,pp28:S28?['lastBar','inBooks','custody'].map(c=>+S.clues.includes(c)).join(''):'',ms28:S28&&S.gt?S.gt.miss||0:0,br28:S28&&S.flags.bar?1:0,cd28:S28&&S.flags.called?1:0,ak28:S28&&S.flags.asked?1:0,nn28:S28?(S.sub||{}).n||0:0,pp27:S27?['signFirst','twoTrail','noAsk'].map(c=>+S.clues.includes(c)).join(''):'',ms27:S27&&S.pp?S.pp.miss||0:0,gv27:S27&&S.flags.given?1:0,sd27:S27&&S.flags.sold?1:0,bk27:S27&&S.flags.back?1:0,nn27:S27?(S.sub||{}).n||0:0,bp26:S26&&S.clues.includes('bellPanel')?1:0,hr26:S.hr,rm26:S26&&S.clues.includes('roomFour')?1:0,vc26:S26&&S.clues.includes('voiceless')?1:0,ms26:S26&&S.ln?S.ln.miss||0:0,tw26:S26&&S.flags.two?1:0,rl26:S26&&S.flags.real?1:0,nn26:S26?(S.sub||{}).n||0:0,ph25:S25&&S.ph?(S.ph.run?1:0):0,ms25:S25&&S.ph?S.ph.miss||0:0,dv25:S25&&S.clues.includes('deadVoice')?1:0,gp25:S25&&S.clues.includes('gap50')?1:0,rd25:S25&&S.flags.read?1:0,nn25:S25?(S.sub||{}).n:0,hm24:S24?['hammer','matTied','joiBag','scarRing','joiSlip'].map(c=>+S.clues.includes(c)).join(''):'',nn24:S24?(S.sub||{}).n:0,pg24:S24?['payTen','payRow','page43'].map(c=>+S.clues.includes(c)).join(''):'',lt24:S24&&S.lt&&S.lt.run?1:0,ms24:S24&&S.lt?S.lt.miss||0:0,on24:S24&&S.clues.includes('lampMan')?1:0,sg24:S24&&S.flags.signed&&!S.flags.unsign?1:0,rd24:S24&&S.flags.read?1:0,wl23:S23&&S.wl?(S.wl.run?2:S.clues.includes('gap12')?1:0):0,ms23:S23&&S.wl?S.wl.miss||0:0,on23:S23&&S.clues.includes('smokeRoad')?1:0,sg23:S23&&S.flags.signed&&!S.flags.unsign?1:0,er22:S22&&S.tr?Object.keys(S.tr.put||{}).length:0,ms22:S22&&S.tr?S.tr.miss||0:0,on22:S22&&S.clues.includes('alone')?1:0,sg22:S22&&S.flags.sold&&!S.flags.unsell?1:0,er21:S21&&S.er?Object.keys(S.er.put||{}).length:0,ms21:S21&&S.er?S.er.miss||0:0,on21:S21&&S.clues.includes('sixHours')?1:0,sg21:S21&&S.flags.signed&&!S.flags.unsign?1:0,al20:S20&&S.al?Object.keys(S.al.put||{}).length:0,ms20:S20&&S.al?S.al.miss||0:0,on20:S20&&S.clues.includes('sixTimes')?1:0,hd20:S20&&S.flags.held?1:0,cp20:S20&&S.flags.cop?1:0,sg20:S20&&S.flags.signed&&!S.flags.unsign?1:0,gr19:S19&&S.gr?Object.keys(S.gr.out||{}).length:0,on19:S19&&S.clues.includes('onlyOne')?1:0,mg19:S19&&S.gr?S.gr.miss||0:0,nk19:S19&&S.flags.nik==='safe'?1:0,sg19:S19&&S.flags.signed&&!S.flags.unsign?1:0,cp19:S19&&S.flags.cop?1:0,dc18:S18?['dec1','dec2','dec3','dec4'].filter(c=>S.clues.includes(c)).length:0,bl18:S18&&S.flags.block?1:0,cp18:S18&&S.flags.cop?1:0,ms18:S18&&S.sc?S.sc.miss||0:0,tp17:S17&&S.tp&&S.tp.done?1:0,bk17:S17&&S.flags.backup?1:0,tin17:S17?S.flags.tin||'-':'-',n17:S17||S18||S19||S20||S21?(S.sub||{}).n||0:0,bk16:S16&&S.cc?Object.keys(S.cc.v||{}).length:0,trust16:S16&&S.flags.trust?1:0,up16:S16?['prang','win','nine','tonkla','aum','lin','nim'].filter(w=>S.flags['up_'+w]).length:0,ccd15:S15&&S.cc&&S.cc.done?1:0,miss15:S15&&S.cc?S.cc.miss||0:0,put15:S15&&S.cc?Object.keys(S.cc.put||{}).length:0,kept:S.flags.kept||0,keep:S.flags.keep||'-',ccd:S14&&S.cc&&S.cc.done?1:0,cco:S14&&S.cc&&S.cc.off?1:0,boy:S14&&S.flags.boyOut?1:0,early:S14&&S.flags.open?1:0,idn:S13&&S.cc&&S.cc.name?1:0,struck:S13&&S.cc?Object.keys(S.cc.out||{}).length:0,miss:S13&&S.cc?S.cc.miss||0:0,hold:S.flags.hold||'-',told:S.flags.told||'-',cg:S9?CASE.cc.caughtN(S):0,log:use.log||0,rh:use.rh||0,pk:(S.stk&&S.stk.pk)||0,pre:use.pre||0,chl:(S.chain||[]).length,end:S.end?S.end.id:'STUCK:'+S.phase+':'+S.node,day:S.day,hr:S.hr||0,money:S.money,trust:S.trust,cond:S.cond,heat:S.heat,n:S.clues.length,boss:CASE.cnt(S,'boss'),hand:CASE.cnt(S,'hand'),minT,maxH,...use,cl:S.clues.slice(),fl:{...S.flags},rhr:S.flags.rescuedAt||null,sub:S.sub?S.sub.n:-1,arcs:Object.keys(CASE.arcs||{}).filter(w=>(S.arc[w]||{}).b>=CASE.arcs[w].beats.length).length,ev:(S.evUsed||[]).length,chat:(S.chatLog||[]).length,pm:(S.pmLog||[]).length,r8:S8?JSON.stringify({ws:S.clues.includes('wiraSign'),ar:S.clues.includes('deedCopy'),pen:['wiraPen','p12pen','buyerCo'].filter(c=>S.clues.includes(c)).length,pd:CASE.tl.proofDeed(S),deal:CASE.tl.deal(S),sub:S.sub,f:Object.keys(S.flags).filter(k=>/kaew|aunt/.test(k))}):'',r7:S7?JSON.stringify({res:CASE.plan.R(S).res,team:CASE.plan.O(S).team,rec:CASE.plan.R(S).rec,oat:(S.stk||{}).oat||0,fake:CASE.plan.R(S).fake}):''});
  }
  return out},{mode,N:Math.min(CHUNK,N-done),TRUTH,TF,NOMEM:!!process.env.NOMEM,NOFOCUS:!!process.env.NOFOCUS,ARCP:process.env.ARCP!=null?+process.env.ARCP:.5}))}
 const avg=k=>(res.reduce((a,r)=>a+r[k],0)/res.length).toFixed(1);const ends={};res.forEach(r=>ends[r.end]=(ends[r.end]||0)+1);
 console.log(mode,JSON.stringify(ends));
 console.log('  avg',['day','hr','money','trust','cond','heat','n','boss','hand','minT','maxH','talk','ins','fix','rent','low','meal','hint','lie','broke','memo','snoop','threat','cam','sub','arc','arcs','ev','chat','pm','board','re','chain','chl','pre','pk','rh','log','cg'].map(k=>k+'='+avg(k)).join(' '));
 if(process.env.FLAGS){const f={};res.forEach(r=>process.env.FLAGS.split(',').forEach(k=>{const v=k+'='+(r.fl[k]??'-');f[v]=(f[v]||0)+1}));console.log('  flags',JSON.stringify(f))}
 if(process.env.CLUES){const f={};res.forEach(r=>r.cl.forEach(c=>f[c]=(f[c]||0)+1));console.log('  clue %',Object.entries(f).sort((a,b)=>b[1]-a[1]).map(([c,v])=>c+':'+Math.round(v*100/res.length)).join(' '))}
 if(process.env.R9){const bc={},ks=global.__k9||(global.__k9=(()=>{global.window={CASES:{}};require('../case9.js');const C=window.CASES.s9.C;return Object.keys(C).filter(k=>C[k].boss||C[k].hand||(C[k].tags||[]).some(t=>t==='boss'||t==='hand'))})());for(const r of res)for(const c of r.cl)if(ks.includes(c))bc[c]=(bc[c]||0)+1;console.log('  r9 held/'+res.length,JSON.stringify(bc))}
 const CASE_C_BOSS='nuanCopy poa queueTicket lastEnv specialQueue oatSlip oatRecord envRecord docsPhoto'.split(' ');if(process.env.R8)res.slice(0,+process.env.R8).forEach(r=>console.log('  r8',r.end,r.boss,r.hand,r.r8));if(process.env.R7)res.slice(0,+process.env.R7).forEach(r=>console.log('  r7',r.end,r.boss,r.day,r.r7.slice(0,120),r.cl.filter(c=>CASE_C_BOSS.includes(c)).join(',')));
  if(season==='s16'){const av=k=>(res.reduce((a,r)=>a+r[k],0)/res.length).toFixed(2);const pc=f=>+(res.filter(f).length*100/res.length).toFixed(1);
  console.log('  s16 %',JSON.stringify(Object.fromEntries(Object.entries(ends).map(([k,v])=>[k,+(v*100/res.length).toFixed(1)]))));
  console.log('  s16 games='+res.length,'stuck='+res.filter(r=>/^STUCK/.test(r.end)).length,'good%='+pc(r=>r.end==='best'||r.end==='found'),'best%='+pc(r=>r.end==='best'),'lost+empty%='+pc(r=>r.end==='lost'||r.end==='empty'),'books6%='+pc(r=>r.bk16>=6),'books='+av('bk16'),'trust%='+pc(r=>r.trust16),'up>=4%='+pc(r=>r.up16>=4),'up='+av('up16'),'clues='+av('n'),'boss>=4%='+pc(r=>r.boss>=4),'hand>=4%='+pc(r=>r.hand>=4))}
  if(season==='s15'){const av=k=>(res.reduce((a,r)=>a+r[k],0)/res.length).toFixed(2);const pc=f=>+(res.filter(f).length*100/res.length).toFixed(1);const cn=k=>res.reduce((o,r)=>(o[r[k]]=(o[r[k]]||0)+1,o),{});
  console.log('  s15 %',JSON.stringify(Object.fromEntries(Object.entries(ends).map(([k,v])=>[k,+(v*100/res.length).toFixed(1)]))));
  console.log('  s15 games='+res.length,'stuck='+res.filter(r=>/^STUCK/.test(r.end)).length,'good%='+pc(r=>r.end==='best'||r.end==='found'),'lost+empty%='+pc(r=>r.end==='lost'||r.end==='empty'),'postsDone%='+pc(r=>r.ccd15),'put='+av('put15'),'miss='+av('miss15'),'kept='+av('kept'),'kept>=3%='+pc(r=>r.kept>=3),'keep='+JSON.stringify(cn('keep')),'clues='+av('n'),'boss='+av('boss'),'hand='+av('hand'),'boss>=6%='+pc(r=>r.boss>=6),'hand>=4%='+pc(r=>r.hand>=4))}
  if(season==='s29'){const pc=f=>+(res.filter(f).length*100/res.length).toFixed(1),av=k=>(res.reduce((a,r)=>a+r[k],0)/res.length).toFixed(2);
  console.log('  s29 games='+res.length,'stuck='+res.filter(r=>/^STUCK/.test(r.end)).length,'good%='+pc(r=>r.end==='best'||r.end==='found'),'best%='+pc(r=>r.end==='best'),'A%='+pc(r=>r.pp29[0]==='1'),'B%='+pc(r=>r.pp29[1]==='1'),'C%='+pc(r=>r.pp29[2]==='1'),'miss='+av('ms29'),'books='+av('bk29'),'>=200%='+pc(r=>r.bk29>=200),'>=300%='+pc(r=>r.bk29>=300),'ote%='+pc(r=>r.ot29),'read%='+pc(r=>r.rd29),'boss%='+pc(r=>r.boss>=15),'hand%='+pc(r=>r.hand>=11),'n='+av('nn29'),'clues='+av('n'),'cond='+av('cond'),'heat='+av('heat'),'money='+av('money'),'trust='+av('trust'));if(process.env.DET)console.log('  det '+res.map(r=>r.end+':'+r.boss+'/'+r.hand+'/'+r.bk29+'/'+r.pp29+'/'+r.nn29+(r.end==='walk'?JSON.stringify(r.sb29):'')).join(' '))}
  if(season==='s28'){const pc=f=>+(res.filter(f).length*100/res.length).toFixed(1),av=k=>(res.reduce((a,r)=>a+r[k],0)/res.length).toFixed(2);
  console.log('  s28 games='+res.length,'stuck='+res.filter(r=>/^STUCK/.test(r.end)).length,'good%='+pc(r=>r.end==='best'||r.end==='found'),'best%='+pc(r=>r.end==='best'),'M%='+pc(r=>r.pp28[0]==='1'),'H%='+pc(r=>r.pp28[1]==='1'),'C%='+pc(r=>r.pp28[2]==='1'),'miss='+av('ms28'),'bar%='+pc(r=>r.br28),'called%='+pc(r=>r.cd28),'asked%='+pc(r=>r.ak28),'boss%='+pc(r=>r.boss>=17),'hand%='+pc(r=>r.hand>=19),'n='+av('nn28'),'clues='+av('n'),'cond='+av('cond'),'heat='+av('heat'),'money='+av('money'),'trust='+av('trust'));if(process.env.DET)console.log('  det '+res.map(r=>r.end+':'+r.boss+'/'+r.hand+'/'+Math.round(r.cond)+'/'+r.nn28).join(' '))}
  if(season==='s27'){const pc=f=>+(res.filter(f).length*100/res.length).toFixed(1),av=k=>(res.reduce((a,r)=>a+r[k],0)/res.length).toFixed(2);
  console.log('  s27 games='+res.length,'stuck='+res.filter(r=>/^STUCK/.test(r.end)).length,'good%='+pc(r=>r.end==='best'||r.end==='found'),'best%='+pc(r=>r.end==='best'),'A%='+pc(r=>r.pp27[0]==='1'),'B%='+pc(r=>r.pp27[1]==='1'),'C%='+pc(r=>r.pp27[2]==='1'),'miss='+av('ms27'),'given%='+pc(r=>r.gv27),'sold%='+pc(r=>r.sd27),'back%='+pc(r=>r.bk27),'boss%='+pc(r=>r.boss>=15),'hand%='+pc(r=>r.hand>=8),'n='+av('nn27'),'clues='+av('n'),'cond='+av('cond'),'heat='+av('heat'),'money='+av('money'),'trust='+av('trust'));if(process.env.DET)console.log('  det '+res.map(r=>r.end+':'+r.boss+'/'+r.hand+'/'+Math.round(r.cond)+'/'+r.nn27).join(' '))}
  if(season==='s30'||season==='s31'||season==='s32'||season==='s33'||season==='s34'||season==='s35'||season==='s36'||season==='s37'||/^s(3[89]|4[0-2])$/.test(season)){const pc=f=>+(res.filter(f).length*100/res.length).toFixed(1),av=k=>(res.reduce((a,r)=>a+r[k],0)/res.length).toFixed(2);
  console.log('  '+season+' games='+res.length,'stuck='+res.filter(r=>/^STUCK/.test(r.end)).length,'good%='+pc(r=>r.end==='best'||r.end==='found'),'best%='+pc(r=>r.end==='best'),'reach%='+pc(r=>r.end==='reach'),'ask3%='+pc(r=>r.ak30>=3),...(season==='s31'?['arm%='+pc(r=>r.se30)]:[]),'askmiss='+av('am30'),'order%='+pc(r=>r.or30),'parcel%='+pc(r=>r.pc30),'mom%='+pc(r=>r.mo30),'boss%='+pc(r=>r.boss>=(season==='s40'||season==='s41'||season==='s42'?10:season!=='s30'?12:11)),'hand%='+pc(r=>r.hand>=(season==='s40'||season==='s41'||season==='s42'?4:6)),'n='+av('nn30'),'clues='+av('n'),'cond='+av('cond'),'heat='+av('heat'),'money='+av('money'),'trust='+av('trust'));if(process.env.DET)console.log('  det '+res.map(r=>r.end+':'+r.boss+'/'+r.hand+'/'+r.ak30+'/'+Math.round(r.cond)+'/'+r.nn30).join(' '))}
  if(season==='s26'){const pc=f=>+(res.filter(f).length*100/res.length).toFixed(1),av=k=>(res.reduce((a,r)=>a+r[k],0)/res.length).toFixed(2);
  console.log('  s26 games='+res.length,'stuck='+res.filter(r=>/^STUCK/.test(r.end)).length,'good%='+pc(r=>r.end==='best'||r.end==='found'),'best%='+pc(r=>r.end==='best'),'room%='+pc(r=>r.rm26),'voice%='+pc(r=>r.vc26),'miss='+av('ms26'),'bell%='+pc(r=>r.tw26),'real%='+pc(r=>r.rl26),'panel%='+pc(r=>r.bp26),'boss%='+pc(r=>r.boss>=14),'hand%='+pc(r=>r.hand>=9),'n='+av('nn26'),'clues='+av('n'),'cond='+av('cond'),'heat='+av('heat'),'money='+av('money'),'trust='+av('trust'));if(process.env.DET)console.log('  det '+res.map(r=>r.end+':'+r.boss+'/'+r.hand+'/'+Math.round(r.cond)+'/'+r.nn26).join(' '))}
  if(season==='s25'){const pc=f=>+(res.filter(f).length*100/res.length).toFixed(1),av=k=>(res.reduce((a,r)=>a+r[k],0)/res.length).toFixed(2);
  console.log('  s25 games='+res.length,'stuck='+res.filter(r=>/^STUCK/.test(r.end)).length,'good%='+pc(r=>r.end==='best'||r.end==='found'),'best%='+pc(r=>r.end==='best'),'order%='+pc(r=>r.ph25),'voice%='+pc(r=>r.dv25),'gap%='+pc(r=>r.gp25),'miss='+av('ms25'),'read%='+pc(r=>r.rd25),'boss11%='+pc(r=>r.boss>=11),'hand8%='+pc(r=>r.hand>=8),'n='+av('n17'),'clues='+av('n'),'cond='+av('cond'),'heat='+av('heat'),'money='+av('money'),'trust='+av('trust'));if(process.env.DET)console.log('  det '+res.map(r=>r.end+':'+r.boss+'/'+r.hand+'/'+Math.round(r.cond)+'/'+r.nn25).join(' '))}
  if(season==='s24'){const pc=f=>+(res.filter(f).length*100/res.length).toFixed(1),av=k=>(res.reduce((a,r)=>a+r[k],0)/res.length).toFixed(2);
  console.log('  s24 games='+res.length,'stuck='+res.filter(r=>/^STUCK/.test(r.end)).length,'good%='+pc(r=>r.end==='best'||r.end==='found'),'best%='+pc(r=>r.end==='best'),'six%='+pc(r=>r.lt24),'light%='+pc(r=>r.on24),'miss='+av('ms24'),'signed%='+pc(r=>r.sg24),'read%='+pc(r=>r.rd24),'pay/row/43='+['1..','.1.','..1'].map(k=>pc(r=>new RegExp('^'+k).test(r.pg24))),'boss6%='+pc(r=>r.boss>=6),'hand5%='+pc(r=>r.hand>=5),'n='+av('n17'),'clues='+av('n'),'cond='+av('cond'),'heat='+av('heat'),'money='+av('money'),'trust='+av('trust'));if(process.env.DET)console.log('  det '+res.map(r=>r.end+':'+r.boss+'/'+r.hand+'/'+r.hm24+'/'+Math.round(r.cond)+'/'+r.nn24).join(' '))}
  if(season==='s23'){const pc=f=>+(res.filter(f).length*100/res.length).toFixed(1),av=k=>(res.reduce((a,r)=>a+r[k],0)/res.length).toFixed(2);
  console.log('  s23 games='+res.length,'stuck='+res.filter(r=>/^STUCK/.test(r.end)).length,'good%='+pc(r=>r.end==='best'||r.end==='found'),'best%='+pc(r=>r.end==='best'),'wall='+av('wl23'),'road%='+pc(r=>r.on23),'miss='+av('ms23'),'blank%='+pc(r=>r.sg23),'boss5%='+pc(r=>r.boss>=5),'hand5%='+pc(r=>r.hand>=5),'n='+av('n17'),'clues='+av('n'),'cond='+av('cond'),'heat='+av('heat'),'money='+av('money'),'trust='+av('trust'))}
  if(season==='s22'){const pc=f=>+(res.filter(f).length*100/res.length).toFixed(1),av=k=>(res.reduce((a,r)=>a+r[k],0)/res.length).toFixed(2);
  console.log('  s22 games='+res.length,'stuck='+res.filter(r=>/^STUCK/.test(r.end)).length,'good%='+pc(r=>r.end==='best'||r.end==='found'),'best%='+pc(r=>r.end==='best'),'rows='+av('er22'),'alone%='+pc(r=>r.on22),'miss='+av('ms22'),'sold%='+pc(r=>r.sg22),'boss5%='+pc(r=>r.boss>=5),'hand5%='+pc(r=>r.hand>=5),'n='+av('n17'),'clues='+av('n'),'cond='+av('cond'),'heat='+av('heat'),'money='+av('money'),'trust='+av('trust'))}
  if(season==='s21'){const pc=f=>+(res.filter(f).length*100/res.length).toFixed(1),av=k=>(res.reduce((a,r)=>a+r[k],0)/res.length).toFixed(2);
  console.log('  s21 games='+res.length,'stuck='+res.filter(r=>/^STUCK/.test(r.end)).length,'good%='+pc(r=>r.end==='best'||r.end==='found'),'best%='+pc(r=>r.end==='best'),'eras='+av('er21'),'six%='+pc(r=>r.on21),'miss='+av('ms21'),'signed%='+pc(r=>r.sg21),'boss5%='+pc(r=>r.boss>=5),'hand5%='+pc(r=>r.hand>=5),'n='+av('n17'),'clues='+av('n'),'cond='+av('cond'),'heat='+av('heat'),'money='+av('money'),'trust='+av('trust'))}
  if(season==='s20'){const pc=f=>+(res.filter(f).length*100/res.length).toFixed(1),av=k=>(res.reduce((a,r)=>a+r[k],0)/res.length).toFixed(2);
  console.log('  s20 games='+res.length,'stuck='+res.filter(r=>/^STUCK/.test(r.end)).length,'good%='+pc(r=>r.end==='best'||r.end==='found'),'best%='+pc(r=>r.end==='best'),'rows='+av('al20'),'six%='+pc(r=>r.on20),'miss='+av('ms20'),'cop%='+pc(r=>r.cp20),'held%='+pc(r=>r.hd20),'signed%='+pc(r=>r.sg20),'boss5%='+pc(r=>r.boss>=5),'hand5%='+pc(r=>r.hand>=5),'n='+av('n17'),'clues='+av('n'),'cond='+av('cond'),'heat='+av('heat'),'money='+av('money'),'trust='+av('trust'))}
  if(season==='s19'){const pc=f=>+(res.filter(f).length*100/res.length).toFixed(1),av=k=>(res.reduce((a,r)=>a+r[k],0)/res.length).toFixed(2);
  const G=res.filter(r=>r.end==='best'||r.end==='found'),gp=f=>+(G.filter(f).length*100/res.length).toFixed(1);console.log('  s19 good ถ้าต้อง ขีดครบ',gp(r=>r.gr19>=5),'มีบรรทัดหก',gp(r=>r.on19),'hand4',gp(r=>r.hand>=4),'ขีดครบ+hand4',gp(r=>r.gr19>=5&&r.hand>=4),'หก+hand4',gp(r=>r.on19&&r.hand>=4));
  console.log('  s19 games='+res.length,'stuck='+res.filter(r=>/^STUCK/.test(r.end)).length,'good%='+pc(r=>r.end==='best'||r.end==='found'),'best%='+pc(r=>r.end==='best'),'grid='+av('gr19'),'six%='+pc(r=>r.on19),'miss='+av('mg19'),'cop%='+pc(r=>r.cp19),'nik%='+pc(r=>r.nk19),'signed%='+pc(r=>r.sg19),'boss5%='+pc(r=>r.boss>=5),'hand4%='+pc(r=>r.hand>=4),'n='+av('n17'),'clues='+av('n'),'cond='+av('cond'),'heat='+av('heat'),'money='+av('money'),'trust='+av('trust'))}
  if(season==='s18'){const pc=f=>+(res.filter(f).length*100/res.length).toFixed(1),av=k=>(res.reduce((a,r)=>a+r[k],0)/res.length).toFixed(2);
  console.log('  s18 games='+res.length,'stuck='+res.filter(r=>/^STUCK/.test(r.end)).length,'good%='+pc(r=>r.end==='best'||r.end==='found'),'best%='+pc(r=>r.end==='best'),'dec4%='+pc(r=>r.dc18===4),'dec='+av('dc18'),'miss='+av('ms18'),'cop%='+pc(r=>r.cp18),'block%='+pc(r=>r.bl18),'boss5%='+pc(r=>r.boss>=5),'hand4%='+pc(r=>r.hand>=4),'n='+av('n17'),'clues='+av('n'),'cond='+av('cond'),'heat='+av('heat'),'money='+av('money'),'trust='+av('trust'))}
  if(season==='s17'){const pc=f=>+(res.filter(f).length*100/res.length).toFixed(1),av=k=>(res.reduce((a,r)=>a+r[k],0)/res.length).toFixed(2);
  console.log('  s17 games='+res.length,'stuck='+res.filter(r=>/^STUCK/.test(r.end)).length,'good%='+pc(r=>r.end==='best'||r.end==='found'),'best%='+pc(r=>r.end==='best'),'tape%='+pc(r=>r.tp17),'backup%='+pc(r=>r.bk17),'burn%='+pc(r=>r.tin17==='burn'),'boss5%='+pc(r=>r.boss>=5),'hand4%='+pc(r=>r.hand>=4),'n='+av('n17'),'clues='+av('n'),'cond='+av('cond'),'heat='+av('heat'),'money='+av('money'),'trust='+av('trust'))}
  if(season==='s14'){const av=k=>(res.reduce((a,r)=>a+r[k],0)/res.length).toFixed(2);const pc=f=>+(res.filter(f).length*100/res.length).toFixed(1);
  console.log('  s14 %',JSON.stringify(Object.fromEntries(Object.entries(ends).map(([k,v])=>[k,+(v*100/res.length).toFixed(1)]))));
  console.log('  s14 games='+res.length,'stuck='+res.filter(r=>/^STUCK/.test(r.end)).length,'good%='+pc(r=>r.end==='best'||r.end==='found'),'alarm+empty%='+pc(r=>r.end==='alarm'||r.end==='empty'),'off%='+pc(r=>r.cco),'clocksDone%='+pc(r=>r.ccd),'boss5%='+pc(r=>r.boss>=5),'boyOut%='+pc(r=>r.boy),'opened%='+pc(r=>r.early),'clues='+av('n'))}
  if(season==='s13'){const sb=res.filter(r=>r.sub>=0),av=k=>(res.reduce((a,r)=>a+r[k],0)/res.length).toFixed(2),cn=k=>res.reduce((o,r)=>(o[r[k]]=(o[r[k]]||0)+1,o),{});
  console.log('  s13 %',JSON.stringify(Object.fromEntries(Object.entries(ends).map(([k,v])=>[k,+(v*100/res.length).toFixed(1)]))));
  console.log('  s13 games='+res.length,'stuck='+res.filter(r=>/^STUCK/.test(r.end)).length,'good='+res.filter(r=>r.end==='best'||r.end==='found').length,'clues='+av('n'),'correctSlots='+(sb.reduce((a,r)=>a+r.sub,0)/(sb.length||1)).toFixed(2),'(submitted '+sb.length+')','identDone='+res.filter(r=>r.idn).length,'struck='+av('struck'),'miss='+av('miss'),'hold='+JSON.stringify(cn('hold')),'told='+JSON.stringify(cn('told')))}
 if(process.env.CLU)console.log('  ของ',process.env.CLU.split(',').map(c=>c+' '+Math.round(res.filter(r=>(r.cl30||[]).includes(c)).length*100/res.length)).join(' · '));console.log('  money<0:',res.filter(r=>r.money<0).length,'trust<25 ever:',res.filter(r=>r.minT<25).length);
}
console.log('errors',errs.slice(0,5));await b.close()})()
