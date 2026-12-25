// ตัวช่วยร่วมของชุดทดสอบ: ใส่ลงหน้าเว็บด้วย page.addInitScript(INPAGE)
// __fill({doer,method,motive,boss}) กรอกแบบฟอร์มสรุปคดีผ่านปุ่มจริง (แผ่นเลือกด้านล่าง) คืนรายการช่องที่เลือกไม่ได้
// __submit() กดยื่นสรุปคดี · __opts(k) รายการตัวเลือกที่เปิดอยู่ของช่อง k
const INPAGE=()=>{
  // วิธีเล่นไม่ขึ้นเองในการทดสอบ ยกเว้นหน้าที่เปิดด้วย ?tut=1 (ห้ามเขียน localStorage ตรงนี้: การเขียนตอนเริ่มหน้าทำให้ค่าที่หน้าก่อนเขียนหายเป็นบางครั้ง)
  if(!/[?&]tut=1/.test(location.search))window.__noTut=1;
  // หน้า "เล่นต่อ" ตอนเปิดหน้าที่มีเกมค้าง: ชุดทดสอบเดิมโหลดหน้าใหม่กลางเกมแล้วเล่นต่อทันที จึงปิดไว้ (tests/funnel.js ทดสอบหน้านี้โดยไม่ใช้ INPAGE)
  window.__noWelcome=1;
  // __chat(k) ตอบไลน์กลุ่มคืนนี้ผ่านปุ่มจริง: เรื่องร้องเรียนตอบด้วย k (ถ้ากดไม่ได้ใช้ ไกล่เกลี่ย หรือปุ่มแรก) ข้อความส่วนตัวตอบตาม window.__dmGo ('wait' ค่าเริ่มต้น) แชตส่วนตัวตอบข้อ window.__pmI (0) แล้วปิดโทรศัพท์
  window.__chat=k=>{if(!window.__game||__game.S.phase!=='chat')return false;const qa=s=>[...document.querySelectorAll(s)].filter(b=>!b.disabled);
    for(let n=0;n<8&&__game.S.phase==='chat';n++){const q=qa('[data-a=qans]');if(q.length){(q.find(b=>b.dataset.k===k)||q.find(b=>b.dataset.k==='mediate')||q[0]).click();continue}
      const d=qa('[data-a=dmans]');if(d.length){const o=CASE.arcs[__game.S.chat.dm].beats[0].opts,i=o.findIndex(x=>x.go===(window.__dmGo||'wait'));d[i>=0?i:0].click();continue}
      const pm=qa('[data-a=pmans]');if(pm.length){(pm[window.__pmI||0]||pm[0]).click();continue}
      const c=qa('[data-a=chatdone]')[0];if(c){c.click();continue}break}return true};
  const tabFile=()=>document.querySelector('[data-tab=file]')?.click();
  window.__opts=k=>{tabFile();const b=document.querySelector(`[data-a=slot][data-k=${k}]`);if(!b)return[];b.click();
    const o=[...document.querySelectorAll('[data-a=opt]')].map(x=>x.dataset.v);document.querySelector('#sheet [data-a=close]')?.click();return o};
  window.__fill=c=>{const miss=[];tabFile();
    for(const k of new Set(['doer','method','motive','boss','at','by','ext','where','brk','mole','record','knew','torn','stage','leak','seventh','front','bought','ledger','when','clock','sat','why','who','how','post','src','one','call','voice','want','hide',...Object.keys(c)])){if(c[k]==null)continue;const b=document.querySelector(`[data-a=slot][data-k=${k}]`);if(!b){miss.push(k);continue}b.click();
      const o=document.querySelector(`[data-a=opt][data-v="${c[k]}"]`);if(o)o.click();else{miss.push(k+':'+c[k]);document.querySelector('#sheet [data-a=close]')?.click()}}
    return miss};
  window.__submit=()=>{tabFile();const b=document.querySelector('[data-a=submit]');if(!b||b.disabled)return false;b.click();return true};
};
// คำตอบที่ถูกของแต่ละซีซัน (ไว้ทดสอบเท่านั้น)
const TRUE={s37:{doer:'mike',boss:'songyot',who:'chod',where:'xray',why:'debt'},s36:{doer:'pkan',boss:'wiw',who:'rain',exit:'back',why:'pay'},s35:{doer:'jeporn',boss:'big',how:'split',mark:'floor',why:'ins'},s34:{doer:'nabdao',boss:'bpong',when:'before3',bed:'swapped',why:'names'},s33:{doer:'maiprom',boss:'dahla',when:'before',own:'alive',why:'voice'},s32:{doer:'montri',boss:'sompong',dark:'rev',where:'fell',why:'wife'},s31:{doer:'wangdee',boss:'dech',extra:'coffin',ask:'guard',why:'bag'},s30:{doer:'chuen',boss:'narong',car:'k4',how:'nohelp',why:'sell'},s29:{boss:'sri',doer:'diw',pay:'never',right:'own',want:'dead'},s28:{doer:'boon',boss:'ote',gold:'parcel',why:'sell',proof:'mine'},s27:{doer:'wan',boss:'boon',order:'sign',fifth:'back',ask:'keep'},s26:{doer:'bas',boss:'tas',where:'r404',fall:'letgo',num:'one7'},s25:{doer:'eua',boss:'nuay',when:'t1950',cause:'list',said:'tape'},s24:{doer:'klin',boss:'joi',where:'r12',cause:'thief',why:'report'},s23:{doer:'theem',boss:'darani',where:'r12',cause:'smoke',why:'hired'},s1:{doer:'chom',method:'cut',motive:'bill',boss:'wit'},s2:{doer:'thana',method:'watch',motive:'bribe',boss:'kru'},s3:{doer:'duen',method:'staged',motive:'ledger',boss:'nat'},s4:{doer:'jo',method:'hijack',motive:'folder',boss:'wira'},s5:{doer:'moo',method:'five',motive:'silence',boss:'lamduan'},s6:{boss:'pakin',method:'swap',motive:'data',where:'locker',brk:'muk'},s7:{boss:'oat',mole:'mai',method:'flood',where:'safe',record:'three'},s8:{boss:'ochit',method:'stroke',where:'board',knew:'raem',torn:'stair'},s9:{boss:'pim',stage:'por',leak:'three',where:'copy',seventh:'alarm'},s10:{boss:'wira',front:'sak',leak:'router',bought:'debt',ledger:'paper'},s11:{boss:'pun',when:'night',where:'laundry',sat:'nine',why:'book'},s12:{boss:'nawin',at:'clinic',by:'truck',ext:'dan',why:'paper'},s13:{boss:'kwan',who:'terd',where:'gen',how:'smoke',why:'meter'},s14:{boss:'darin',when:'half',clock:'chet20',where:'spiral',why:'stamp'},s15:{boss:'kong',how:'manual',post:'back',src:'typist',why:'sched'},s16:{boss:'tham',how:'wait',where:'fund',why:'speech',one:'heir'},s17:{boss:'pat',call:'pai',voice:'cut',want:'book',hide:'callback'},s18:{boss:'toey',where:'floor2',code:'may',out:'veg',why:'hear'},s19:{boss:'thaen',how:'voice',pick:'rule',what:'pink',next:'nik'},s20:{boss:'ampai',voice:'model',busy:'busy',place:'sew',end:'coop'},s21:{doer:'choei',boss:'loet',dead:'before',key:'hook',why:'open'},s22:{doer:'darani',boss:'wasan',when:'landing',use:'sell',why:'sale'}};
// ซีซั่น 2: ชุดทดสอบที่วนตอนรวมทุกตอนที่มีไฟล์ caseN.js แล้ว (s11 ถึง s16 และ s17 s18 ของซีซั่น 3) ยังไม่มีก็ข้ามไปเฉยๆ · S2 = รายการรหัสตอน · S2E = ต่อท้ายรายการ EPS
const S2=[11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30].filter(n=>require('fs').existsSync(require('path').join(__dirname,'..','case'+n+'.js'))).map(n=>'s'+n),S2E=S2.map(x=>','+x).join('');
// ตอนที่ 10: สถานะที่จบดีที่สุดได้ (ป้ารับปากขึ้นให้การ กระดานครบห้าข้อ ซ้อมพยานแล้ว ทุกคนยืนข้างคุณ 80) ใช้ใน features chat2 และ route_s10
const LO80=Object.fromEntries(['pa','sri','ton','jam','meen','mod','nuan','kaew','por','pim','korn','ek','hong'].map(w=>[w,80]));
const BEST10=()=>({flags:{paStand:1},cc:{lo:{...LO80},bd:{k1:{w:'jam',ev:'keyRule',st:'own'},k2:{w:'sri',ev:'tinBook',st:'own'},k3:{w:'mod',ev:'oatCase',st:'own'},k4:{w:'pim',ev:'pimStmt',st:'deny'},k5:{w:'meen',ev:'realLedger',st:'deny'}},prep:{jam:1,sri:1,mod:1,pim:1,meen:1}}});
module.exports={INPAGE,TRUE,BEST10,S2,S2E};
