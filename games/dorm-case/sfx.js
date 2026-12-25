// เสียงทั้งหมดสังเคราะห์ด้วย WebAudio ไม่มีไฟล์เสียง: SFX.play(name), SFX.ambient({on,night,heat,open,tense,scene,mg}) · scene เลือกชั้นเสียงใน SCN
window.SFX=(function(){
let ac=null,L={},pn=0,bar=0,master,rainG,rainF,droneG,muted=false,st={on:false},beat=0,noiseBuf;
try{muted=localStorage.getItem('dormcase_mute')==='1'}catch(e){}
function unlock(){
  if(ac){if(ac.state==='suspended')ac.resume();return}
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  try{ac=new AC()}catch(e){ac=null;return}
  master=ac.createGain();master.gain.value=muted?0:.8;master.connect(ac.destination);
  noiseBuf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  // ฝน: noise วนลูปผ่าน lowpass
  const rs=ac.createBufferSource();rs.buffer=noiseBuf;rs.loop=true;rainF=ac.createBiquadFilter();rainF.type='lowpass';rainF.frequency.value=3000;
  rainG=ac.createGain();rainG.gain.value=0;rs.connect(rainF).connect(rainG).connect(master);rs.start();
  // เสียงต่ำกดดัน: saw สองตัวเพี้ยนกัน ดังตามค่าถูกจับตา
  droneG=ac.createGain();droneG.gain.value=0;const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=160;lp.connect(droneG).connect(master);
  [55,58.3].forEach(f=>{const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=f;o.connect(lp);o.start()});
  // ชั้นเสียงพื้นของฉาก: noise กรองความถี่ + ไฟนีออน ดังตาม SCN[ฉาก]
  const lay=(n,type,f,q,lfo,depth)=>{const s=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain(),m=ac.createGain();s.buffer=noiseBuf;s.loop=true;s.playbackRate.value=.6+Math.random()*.3;fl.type=type;fl.frequency.value=f;fl.Q.value=q;g.gain.value=0;
    const o=ac.createOscillator(),og=ac.createGain();o.frequency.value=lfo;og.gain.value=depth;o.connect(og).connect(m.gain);o.start();m.gain.value=1;s.connect(fl).connect(m).connect(g).connect(master);s.start();L[n]=g};
  lay('water','bandpass',420,.8,.31,.6);lay('traffic','lowpass',170,.4,.07,.5);lay('crowd','bandpass',620,1.1,2.3,.45);lay('wind','bandpass',330,.7,.11,.7);lay('machine','lowpass',110,2.5,3.1,.35);
  {const g=ac.createGain(),lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=420;g.gain.value=0;[100,200.6,300].forEach((f,i)=>{const o=ac.createOscillator(),v=ac.createGain();o.type=i?'sine':'triangle';o.frequency.value=f;v.gain.value=[.6,.3,.16][i];o.connect(v).connect(lp);o.start()});lp.connect(g).connect(master);L.hum=g}
  setInterval(tickAmb,450);ambient(st);
}
function env(g,t,a,peak,d){g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(0.0001,t+a+d)}
function tone(type,f0,f1,t,dur,peak,lpf){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);if(f1)o.frequency.exponentialRampToValueAtTime(f1,t+dur);
  env(g,t,.008,peak,dur);let n=o;if(lpf){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=lpf;o.connect(f);n=f}n.connect(g).connect(master);o.start(t);o.stop(t+dur+.1)}
function noise(t,dur,peak,type,freq){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseBuf;f.type=type;f.frequency.value=freq;env(g,t,.005,peak,dur);
  s.connect(f).connect(g).connect(master);s.start(t,Math.random());s.stop(t+dur+.1)}
const thump=(t,v,lp)=>{noise(t,.12,v,'lowpass',lp||220);tone('sine',75,40,t,.14,v)};
const FX={
 click:t=>tone('sine',1100,700,t,.04,.06),
 talk:t=>{tone('triangle',330,300,t,.07,.08);tone('triangle',390,360,t+.09,.07,.07)},
 search:t=>{noise(t,.18,.12,'highpass',2500);noise(t+.22,.14,.09,'highpass',3200)},
 clue:t=>{tone('sine',880,0,t,.25,.14);tone('sine',1318,0,t+.12,.4,.12)},
 coin:t=>{tone('square',1400,0,t,.05,.04);tone('square',1900,0,t+.06,.08,.04)},
 bad:t=>tone('sawtooth',160,70,t,.35,.12,500),
 paper:t=>{noise(t,.3,.16,'highpass',1800);noise(t+.5,.2,.1,'highpass',2600)},
 steps:t=>{for(let i=0;i<6;i++)thump(t+i*.62,.38-i*.03)},
 knock:t=>{for(let i=0;i<3;i++)thump(t+i*.19,.5,700)},
 drumL:t=>{tone('sine',118,56,t,.42,.42);noise(t,.05,.3,'lowpass',620);tone('triangle',176,84,t,.16,.12)},
 drumR:t=>{tone('sine',138,66,t,.34,.38);noise(t,.04,.26,'lowpass',820);tone('triangle',206,98,t,.13,.12)},
 drum6:t=>{for(let i=0;i<6;i++){tone('sine',112,52,t+i*.78,.6,.3);noise(t+i*.78,.05,.16,'lowpass',520)}},
 creak:t=>{tone('sawtooth',180,240,t,.7,.07,900);tone('sawtooth',250,170,t+.75,.5,.06,900)},
 power:t=>{tone('sawtooth',240,28,t,1.1,.22,700);noise(t,.05,.3,'highpass',1000);
   for(let i=0;i<4;i++)thump(t+1.6+i*.6,.36);tone('square',820,860,t+4.2,.25,.035,1800);tone('square',860,800,t+4.6,.3,.035,1800)},
 sting:t=>{[110,116.5,164.8].forEach(f=>tone('sawtooth',f,f*.97,t,1.3,.1,900));thump(t,.5)},
 ring:t=>{for(let i=0;i<2;i++){tone('sine',440,0,t+i*.5,.3,.07);tone('sine',480,0,t+i*.5,.3,.07)}},
 // เสียงของฉาก (บรรยากาศ ไม่ใช่หลักฐาน)
 bike:t=>{for(let i=0;i<9;i++){const v=[.02,.035,.055,.08,.1,.085,.06,.035,.018][i];tone('sawtooth',i<5?84+i*5:104-i*5,i<5?90+i*5:96-i*5,t+i*.42,.5,v,360)}noise(t+1,2.4,.035,'lowpass',500)},
 car:t=>{noise(t,1.6,.05,'lowpass',420);noise(t+1.1,1.8,.07,'lowpass',620)},
 thunder:t=>{noise(t+.9,.3,.3,'lowpass',420);noise(t+1.1,2.8,.42,'lowpass',150)},
 drip:t=>{tone('sine',1250,640,t,.07,.05);tone('sine',900,520,t+.09,.05,.02)},
 cricket:t=>{const f=4100+Math.random()*500;for(let i=0;i<4;i++)tone('sine',f,0,t+i*.055,.03,.012)},
 gecko:t=>{for(let i=0;i<4;i++){tone('square',520,390,t+i*.95,.09,.026,1100);tone('square',330,250,t+i*.95+.2,.2,.032,900)}},
 bird:t=>{const f=2200+Math.random()*900,n=2+Math.random()*3|0;for(let i=0;i<n;i++)tone('sine',f*(1+i*.06),f*(1.25-i*.05),t+i*.12,.07,.026)},
 koel:t=>{for(let i=0;i<4;i++){const f=760+i*55;tone('sine',f,f*1.32,t+i*.85,.2,.03);tone('sine',f*1.32,f*1.15,t+i*.85+.24,.24,.026)}},
 dog:t=>{for(let i=0;i<3;i++){tone('sawtooth',300,170,t+i*.42,.11,.018,620);noise(t+i*.42,.07,.01,'bandpass',700)}},
 tick:t=>noise(t,.018,.035,'highpass',3600),
 sizzle:t=>{noise(t,1.5,.03,'highpass',4200);for(let i=0;i<3;i++)tone('triangle',1500,1300,t+.3+i*.24,.05,.018)},
 bell:t=>{[392,786,1180].forEach((f,i)=>tone('sine',f,0,t,2.6-i*.6,.05/(i+1)))},
 radio:t=>{noise(t,.5,.022,'bandpass',1700);tone('square',980,0,t+.55,.06,.01,1600)},
 // เสียงของซีซั่น 4: เรือหางยาวไกล ๆ คนพึมพำ จิ้งหรีดทั้งทุ่ง ฝน เสียงแชต
 boat:t=>{for(let i=0;i<14;i++)tone('sawtooth',62+i%3*4,58,t+i*.14,.13,.012+.03*Math.sin((i+1)/15*Math.PI),300);noise(t+.6,1.9,.03,'lowpass',520)},
 murmur:t=>{for(let i=0;i<7;i++){const f=150+(i*37%60);tone('triangle',f,f*.88,t+i*.21,.17,.026,480)}noise(t,1.5,.012,'bandpass',420)},
 crickets:t=>{for(let j=0;j<3;j++){const f=3900+j*260;for(let i=0;i<4;i++)tone('sine',f,0,t+j*.33+i*.055,.03,.012)}},
 rain:t=>{noise(t,2.4,.06,'highpass',2600);noise(t+.2,2.2,.05,'lowpass',500)},
 chat:t=>{tone('sine',1040,1320,t,.08,.05);tone('sine',1320,1560,t+.42,.08,.04)},
 tape:t=>{noise(t,.05,.14,'highpass',1500);noise(t+.12,1.4,.025,'bandpass',2300);tone('triangle',210,206,t+.12,1.3,.012,500)},
 beep:t=>{tone('sine',990,0,t,.11,.018,2200);tone('sine',990,0,t+1.1,.11,.013,2200)},
 trolley:t=>{for(let i=0;i<12;i++){noise(t+i*.17,.09,.022*Math.sin((i+1)/13*Math.PI),'lowpass',750);if(i%3===0)tone('triangle',620,560,t+i*.17,.04,.006,1500)}},
 lift:t=>{tone('sine',660,0,t,1.3,.022,1800);tone('sine',523,0,t+.45,1.6,.02,1600)},
 win:t=>[523,659,784,1047].forEach((f,i)=>tone('triangle',f,0,t+i*.16,.6,.12)),
 lose:t=>[220,207.6,174.6,130.8].forEach((f,i)=>tone('sawtooth',f,0,t+i*.3,.9,.09,600))
};
// ระดับเสียงพื้นของแต่ละฉาก (0-1) และเสียงแทรก ev ที่สุ่มดังนาน ๆ ครั้ง: n = เฉพาะกลางคืน d = เฉพาะกลางวัน
const VOL={water:.05,traffic:.16,crowd:.045,wind:.05,machine:.22,hum:.014};
const NT=['cricket','cricket','cricket','gecko','dog'],DY=['bird','bird','bird','koel'],CI=['tick'];
const SCN={u_corr:{hum:1,n:['gecko','cricket'],ev:['steps2'],d:['bird']},u_dorm:{traffic:.3,wind:.4,crowd:.15,n:NT,d:DY},u_room:{hum:.5,n:['cricket','gecko'],d:['bird']},u_laundry:{wind:.8,machine:.2,traffic:.2,n:['drip','cricket'],d:['drip','bird']},u_exam:{hum:.6,ev:['beep']},u_lib:{hum:.5,ev:['trolley']},
 u_club:{hum:.5,crowd:.25,n:['radio'],d:['radio','bird']},u_tutor:{hum:.5,wind:.2,n:NT,d:['bird']},u_guard:{hum:.9,n:['radio','cricket'],d:['radio','car']},u_store:{hum:.6,machine:.2,ev:['lift','trolley']},u_office:{hum:.6,n:NT,d:DY,tick:1},u_canteen:{crowd:.4,traffic:.3,n:['sizzle','cricket'],d:['sizzle','bird']},
 ext:{traffic:.5,wind:.4,n:NT,d:DY},ext06:{traffic:.4,wind:.3,n:NT,d:DY},park:{traffic:.4,wind:.4,n:NT,d:DY},booth:{traffic:.4,wind:.4,hum:.4,n:NT,d:DY},shop:{traffic:.5,hum:.8,n:['cricket','gecko'],d:['bird','sizzle']},market:{crowd:1,traffic:.3,n:['sizzle','sizzle','bell'],d:['sizzle','bird']},
 roof:{wind:1,traffic:.5,n:['dog','cricket'],d:['bird','koel']},rooftarp:{wind:1},ledge:{wind:1,traffic:.4},tank:{wind:.9,water:.2,n:['drip'],d:['drip','bird']},stair:{wind:.5,n:NT,d:DY},lot:{traffic:.7,n:NT,d:DY},under:{traffic:1,wind:.4},nuanh:{wind:.3,n:NT,d:DY},wat:{wind:.5,n:['cricket','bell','gecko'],d:['bell','bird','koel']},
 flood:{water:1,wind:.5,n:['drip']},lobby:{water:.7,ev:['drip']},store:{water:.8,ev:['drip','drip']},stairw:{water:.9,ev:['drip','drip']},shelter:{water:.5,ev:['drip']},gen:{machine:.3,wind:.7},blackout:{wind:.6,n:NT},
 corr:{hum:1,n:['gecko'],ev:['steps2']},office:{hum:.5,tick:1},oldoff:{tick:1},oatoff:{tick:1},coop:{tick:1,hum:.4},station:{hum:.8,tick:1,ev:['radio']},util:{hum:1,machine:.35,ev:['drip']},laundry:{machine:1,water:.3,hum:.6},kitchen:{ev:['sizzle']},clinic:{hum:.9},copy:{hum:.9,machine:.25},mailrow:{hum:1},post:{hum:.3},
 cinema:{machine:.3,hum:.4},hall:{hum:.6},faculty:{hum:.5,tick:1},study:{tick:1},r104:{tick:1},r204:{tick:1},r303:{traffic:.25,n:['cricket','gecko'],d:['bird']},r404:{wind:.4,ev:['drip']},band:{hum:1},gold:{hum:.5},board:{hum:.4},firm:{tick:1},court:{tick:1},cell:{hum:.7,ev:['drip','steps2']},visit:{hum:1},carpark:{machine:.3,ev:['drip']},archive:{hum:.8},landoff:{hum:.8,crowd:.25},
 // แฟ้มลับ (หอผู้ป่วยกลางคืน): เบา นาน ๆ ครั้ง · p = โอกาสดังเสียงแทรกต่อจังหวะ
 // ซีซั่น 2 ตอนคืนรับน้อง
 u_camp:{wind:.6,n:['cricket','cricket','gecko'],d:['bird','koel']},u_weir:{wind:.45,water:.35,n:['cricket','gecko','drip'],d:['bird','koel','drip']},u_pump:{wind:.25,hum:.15,ev:['drip','drip'],n:['cricket'],d:['bird']},u_gate:{wind:.5,n:['cricket','bird'],d:['bird','koel','car']},
 u_desk:{hum:.7,machine:.1,ev:['tick']},u_qa:{hum:.35,p:.03,tick:1},u_srv:{hum:1,machine:.55},u_glass:{hum:.5,tick:1,p:.03,ev:['trolley']},u_pantry:{hum:.9,machine:.2,p:.05,ev:['drip','creak']},u_lob:{hum:.5,traffic:.3,p:.05,n:['radio','lift']},u_mom:{wind:.25,n:['cricket','gecko','cricket']},u_barn:{wind:.45,n:['cricket','cricket','dog']},u_two:{hum:.55,wind:.12,ev:['creak','lift']},u_inter:{hum:.7,tick:1,p:.04,ev:['tick']},u_shoes:{hum:.8,wind:.1,p:.05,ev:['steps2','lift','drip']},u_fan:{machine:.8,hum:.4,wind:.3,p:.04,ev:['tick','creak']},u_orch:{wind:.35,n:['cricket','gecko'],p:.04,ev:['drip','bell']},u_row:{water:.45,wind:.25,p:.05,ev:['creak','drip'],n:['cricket','dog','gecko']},u_wake:{wind:.3,p:.04,ev:['bell'],n:['cricket','gecko','cricket']},u_forty:{hum:.6,p:.09,wind:.1,ev:['creak','paper']},u_dir:{hum:.3,tick:1,ev:['creak']},u_booth:{hum:.18,p:.02},u_coop:{hum:.35,wind:.15,n:['cricket','gecko'],ev:['drip']},u_sew:{machine:.5,wind:.2,n:['cricket','cricket','gecko']},u_dawn:{traffic:.35,water:.12,n:['bird','bird']},
 u_muds:{wind:.45,water:.12,p:.05,n:['cricket','dog','drip'],d:['bird','koel','drip']},u_muds48:{wind:.25,crowd:.35,n:['dog','cricket']},u_dlob:{tick:1,hum:.2,p:.04,ev:['creak'],n:['gecko'],d:['bird']},u_dkit:{hum:.2,p:.05,ev:['sizzle','creak'],n:['cricket']},u_dkit48:{crowd:.2,p:.05,ev:['sizzle'],n:['cricket']},u_drypier:{water:.25,wind:.35,p:.05,n:['cricket','sizzle'],d:['bird','sizzle','koel']},u_loet:{tick:1,wind:.2,p:.04,ev:['creak'],n:['gecko'],d:['bird']},
 u_r13:{wind:.2,tick:1,p:.05,ev:['creak'],n:['drip']},u_r12:{wind:.12,p:.05,ev:['drip','creak'],n:['drip']},u_dcorr:{wind:.15,p:.08,ev:['creak','knock'],n:['creak']},u_dgen:{hum:.5,p:.05,ev:['drip'],n:['drip']},u_dlinen:{wind:.3,p:.05,ev:['creak'],n:['creak']},u_dswitch:{tick:1,wind:.1,p:.05,ev:['creak'],n:['creak']},u_dout:{wind:.4,p:.09,ev:['bird'],n:['cricket']},u_dwall49:{wind:.15,p:.06,ev:['creak','drip'],n:['creak']},u_doffs:{tick:1,wind:.1,p:.04,ev:['creak'],n:['creak']},
 u_pyard:{crowd:.7,wind:.15,water:.15,p:.07,ev:['murmur'],n:['dog','cricket']},u_pstage:{crowd:.35,hum:.15,p:.05,ev:['creak'],n:['cricket']},u_psound:{crowd:.35,water:.35,hum:.2,p:.06,ev:['click','drip'],n:['drip']},u_ppress:{hum:.2,tick:1,p:.06,ev:['creak','paper'],n:['cricket','dog']},u_pseat:{crowd:.3,water:.2,wind:.2,p:.06,ev:['drip'],n:['drip','dog']},u_pkitchen:{crowd:.35,water:.3,p:.09,ev:['sizzle','drip'],n:['drip']},u_pgold:{crowd:.4,tick:1,p:.04,ev:['coin'],n:['cricket']},u_poffice:{tick:1,crowd:.2,water:.2,p:.04,ev:['paper'],n:['drip']},u_pnight:{wind:.3,p:.06,ev:['creak'],n:['cricket','dog','gecko']},u_p1950:{tick:1,water:.4,crowd:.25,p:.05,ev:['creak'],n:['drip']},
 u_chall:{crowd:.12,hum:.3,tick:.12,p:.05,ev:['creak'],n:['creak'],d:['creak','bird']},u_ctree:{wind:.3,crowd:.05,p:.09,ev:['bird','koel'],n:['cricket'],d:['bird','koel']},u_cstall:{wind:.15,crowd:.1,hum:.1,p:.07,ev:['bird'],n:['cricket'],d:['bird']},u_cback:{wind:.2,p:.06,ev:['drip','bird'],n:['drip'],d:['drip','bird']},
 u_csurv:{wind:.25,crowd:.05,p:.07,ev:['bird'],n:['cricket'],d:['bird','koel']},u_carch:{wind:.1,tick:.12,p:.06,ev:['creak'],n:['creak'],d:['creak']},u_cguard:{hum:.2,wind:.12,p:.05,ev:['bird'],n:['cricket'],d:['bird']},u_cdepot:{wind:.2,hum:.15,p:.08,ev:['drip','bird'],n:['drip'],d:['drip','bird']},u_cland:{wind:.4,p:.08,ev:['koel','creak'],n:['cricket'],d:['koel','bird','creak']},
 u_dfun:{crowd:.15,wind:.12,hum:.1,p:.06,ev:['bird'],n:['cricket'],d:['bird','koel']},u_droom:{hum:.12,tick:.14,p:.05,ev:['creak'],n:['creak'],d:['bird','creak']},u_durn:{wind:.25,p:.07,ev:['bird'],n:['cricket'],d:['bird','koel']},u_dhouse:{wind:.18,p:.07,ev:['bird','creak'],n:['cricket'],d:['bird','koel']},
 u_dstall:{wind:.15,crowd:.08,p:.07,ev:['bird'],n:['cricket'],d:['bird']},u_droad:{rain:.5,wind:.2,p:.05,ev:['drip'],n:['drip']},u_dphone:{wind:.2,crowd:.05,p:.06,ev:['bird'],n:['cricket'],d:['bird','koel']},
 u_lpier:{crowd:.16,wind:.1,p:.07,ev:['cricket','drip'],n:['cricket','drip']},u_lbank:{crowd:.12,wind:.12,p:.08,ev:['cricket'],n:['cricket']},u_lhouse:{wind:.24,p:.08,ev:['cricket','creak'],n:['cricket','creak']},
 u_lriver:{wind:.12,p:.09,ev:['drip','cricket'],n:['drip','cricket']},u_lcopy:{wind:.08,tick:.16,p:.05,ev:['creak'],n:['creak','cricket']},
 u_btower:{wind:.35,p:.06,ev:['cricket'],n:['cricket'],d:['koel','bird']},u_bdrum:{wind:.4,p:.06,ev:['creak','cricket'],n:['creak','cricket'],d:['bird']},u_bsala:{wind:.15,crowd:.06,p:.06,ev:['cricket'],n:['cricket'],d:['bird','koel']},u_bschool:{wind:.25,tick:.2,p:.05,ev:['cricket','gecko'],n:['cricket','gecko'],d:['bird']},u_bhome:{wind:.15,p:.05,ev:['gecko'],n:['gecko','cricket'],d:['bird']},
 u_bpan:{wind:.2,p:.06,ev:['cricket','gecko'],n:['cricket','gecko'],d:['bird']},u_bso:{hum:.2,wind:.1,p:.06,ev:['cricket'],n:['cricket'],d:['bird']},u_blao:{wind:.15,p:.06,ev:['creak','cricket'],n:['creak','cricket'],d:['bird']},u_boffice:{tick:.35,hum:.12,p:.05,ev:['gecko'],n:['gecko'],d:['bird']},u_bkit:{hum:.15,wind:.1,p:.06,ev:['drip','cricket'],n:['drip','cricket'],d:['bird']},
 u_ahall:{hum:.2,wind:.1,tick:.25,p:.05,ev:['creak','cricket'],n:['cricket'],d:['bird']},u_arec:{wind:.12,tick:.2,p:.05,ev:['creak','gecko'],n:['gecko'],d:['creak']},u_afield:{wind:.4,p:.08,ev:['cricket'],n:['cricket'],d:['bird']},u_amill:{hum:.35,wind:.15,p:.06,ev:['creak','cricket'],n:['cricket'],d:['bird']},u_abee:{wind:.25,hum:.25,p:.07,ev:['cricket'],n:['cricket'],d:['bird','koel']},u_aclin:{hum:.2,tick:.3,p:.05,ev:['gecko'],n:['gecko'],d:['bird']},
 u_atruck:{wind:.25,p:.07,ev:['cricket','creak'],n:['cricket'],d:['bird']},u_acrem:{wind:.35,p:.06,ev:['cricket'],n:['cricket'],d:['koel','bird']},u_ahouse:{wind:.2,p:.07,ev:['gecko','cricket'],n:['gecko','cricket'],d:['bird']},u_aterm:{hum:.2,tick:.35,p:.04,ev:['creak'],n:['gecko'],d:['bird']},u_amkt:{crowd:.12,wind:.15,p:.06,ev:['cricket'],n:['cricket'],d:['bird']},
 u_fburnset:{wind:.35,crowd:.12,p:.07,ev:['cricket','creak'],n:['cricket'],d:['bird']},u_ffour:{wind:.3,hum:.08,p:.06,ev:['creak','drip'],n:['drip','creak'],d:['creak']},u_fxray:{hum:.3,tick:.3,p:.05,ev:['creak','drip'],n:['drip'],d:['drip']},u_ftree:{wind:.4,p:.08,ev:['cricket','gecko'],n:['cricket'],d:['bird','koel']},
 u_fset:{wind:.35,crowd:.06,p:.06,ev:['creak','bird'],n:['cricket'],d:['bird','creak','koel']},u_fback:{wind:.4,p:.07,ev:['creak','bird'],n:['cricket'],d:['bird','koel']},u_fblood:{water:.25,hum:.2,p:.06,ev:['drip','creak'],n:['drip'],d:['drip','creak']},u_fcold:{hum:.35,water:.15,p:.05,ev:['drip'],n:['drip'],d:['drip']},u_fstar:{wind:.2,tick:.6,p:.05,ev:['paper','bird'],n:['cricket'],d:['bird','paper']},u_fcloth:{wind:.15,crowd:.08,p:.06,ev:['paper','creak'],n:['gecko'],d:['bird','trolley']},u_fpress:{wind:.4,crowd:.2,p:.08,ev:['bird','koel'],n:['cricket'],d:['bird','koel','bird']},
 u_flift:{wind:.3,hum:.2,p:.07,ev:['creak','tick'],n:['creak','drip'],d:['bird','creak']},u_fpit:{water:.3,machine:.25,hum:.2,p:.07,ev:['drip','creak'],n:['drip','drip','creak'],d:['drip','creak']},u_fward:{wind:.3,crowd:.08,p:.06,ev:['creak'],n:['cricket','creak'],d:['bird','koel']},u_fbig:{tick:1,wind:.15,p:.05,ev:['paper','tick'],n:['gecko'],d:['bird','paper']},u_fdir:{wind:.25,tick:.6,p:.05,ev:['paper','creak'],n:['gecko','cricket'],d:['bird']},u_fcut:{machine:.35,hum:.3,p:.06,ev:['tick','paper'],n:['tick','creak']},u_fboard:{wind:.25,crowd:.12,p:.06,ev:['paper','creak'],n:['gecko','creak'],d:['bird','trolley']},
 u_fmorgue:{hum:.45,wind:.12,p:.05,ev:['drip','creak'],n:['drip','creak']},u_fcorr:{wind:.35,hum:.2,p:.07,ev:['creak','drip'],n:['knock','creak','drip']},u_fmake:{hum:.4,wind:.1,p:.05,ev:['creak'],n:['gecko']},u_fcam:{machine:.3,hum:.35,p:.05,ev:['tick','creak'],n:['creak']},u_fhall:{wind:.25,crowd:.12,p:.06,ev:['trolley','creak'],n:['gecko','creak'],d:['bird','koel']},u_foffice:{tick:1,hum:.2,p:.05,ev:['paper'],n:['gecko']},u_fcater:{water:.35,wind:.2,crowd:.15,p:.07,ev:['sizzle','drip'],n:['drip','cricket'],d:['bird','sizzle']},u_fgate:{water:.5,wind:.35,p:.06,ev:['drip'],n:['dog','cricket'],d:['bird','dog','koel']},u_fstore:{wind:.15,p:.05,ev:['creak','paper'],n:['creak','gecko']},u_fwash:{water:.25,hum:.3,machine:.2,p:.06,ev:['drip'],n:['drip','drip','creak']},u_fdawn:{wind:.3,crowd:.15,p:.08,ev:['bird','koel'],n:['bird'],d:['bird','koel']},
 u_tcrowd:{rail:.8,p:.05,ev:['creak'],n:['creak','coin']},u_tcards:{rail:.8,p:.04,ev:['creak'],n:['creak']},u_tcut:{wind:.4,p:.06,ev:['creak'],n:['cricket','creak']},u_tend:{wind:.25,crowd:.2,p:.07,ev:['bird','koel'],n:['bird'],d:['bird','koel']},
 u_ttun:{wind:.35,machine:.35,p:.05,ev:['creak'],n:['cricket','creak']},u_tniche:{rail:.35,wind:.4,p:.07,ev:['drip'],n:['drip','drip']},u_tnest:{rail:.8,machine:.5,p:.05,ev:['creak'],n:['creak']},u_tdark:{rail:1,p:.06,ev:['creak','coin'],n:['creak']},
 u_tsleep:{rail:1,p:.05,ev:['creak'],n:['creak']},u_tberth:{rail:1,p:.05,ev:['creak'],n:['creak']},u_tlinen:{rail:.8,p:.04,ev:['creak'],n:['creak']},u_tdine:{rail:.8,crowd:.12,p:.07,ev:['sizzle','coin'],n:['sizzle']},u_toffice:{rail:.75,tick:1,p:.04,ev:['paper'],n:['creak']},u_tcab:{rail:1,machine:.5,p:.05,ev:['creak'],n:['creak']},u_tbag:{rail:1,wind:.35,p:.05,ev:['creak'],n:['creak']},u_tyard:{wind:.3,machine:.18,p:.06,ev:['creak'],n:['cricket','dog','creak']},u_tstat:{wind:.2,machine:.2,p:.06,ev:['bird'],n:['cricket','gecko','cricket'],d:['bird','koel']},u_tgap:{rail:1,wind:.6,p:.05,ev:['creak'],n:['creak']},u_tdawn:{rail:.7,p:.04,ev:['bird'],n:['bird']},
 u_tcoffin:{rail:1,wind:.2,p:.05,ev:['creak'],n:['creak']},u_tplat:{wind:.35,p:.07,ev:['bird'],n:['cricket','gecko','cricket'],d:['bird']},u_tseat:{rail:.95,crowd:.06,p:.05,ev:['creak'],n:['creak']},u_tdech:{rail:.9,tick:.5,p:.05,ev:['creak','coin'],n:['creak']},
 u_zshelf:{hum:.25,tick:1,p:.04,ev:['paper','creak'],n:['creak','cricket']},u_zold:{hum:.2,tick:.7,p:.05,ev:['creak','dog'],n:['cricket','gecko']},u_zvan:{water:.45,crowd:.1,p:.05,ev:['drip','dog'],n:['drip','cricket']},u_zenv:{hum:.35,p:.04,ev:['paper','steps'],n:['gecko','cricket']},u_zmap:{hum:.4,crowd:.16,p:.05,ev:['beep','ring'],n:['beep']},u_zcar:{crowd:.3,traffic:.4,p:.06,ev:['bird','steps'],n:['bird']},u_zback:{crowd:.45,p:.06,ev:['paper','steps','dog'],n:['cricket']},u_zdawn:{crowd:.35,wind:.2,p:.07,ev:['bird','koel','bike'],n:['bird']},u_zthree:{crowd:.25,p:.07,ev:['bird','sizzle','steps'],n:['bird']},
 u_gfront:{crowd:.5,traffic:.25,p:.06,ev:['steps','dog','bike'],n:['cricket']},u_gbox:{crowd:.45,p:.05,ev:['steps','coin'],n:['cricket']},u_gnight:{water:.6,crowd:.25,p:.06,ev:['drip','dog'],n:['drip','thunder']},u_gsafe:{hum:.35,tick:1,p:.03,ev:['creak'],n:['creak']},u_gforge:{hum:.3,crowd:.12,p:.05,ev:['creak'],n:['gecko']},u_groom:{hum:.4,crowd:.14,machine:.08,p:.05,ev:['beep','creak'],n:['gecko']},
 u_gpost:{hum:.35,traffic:.3,machine:.1,p:.06,ev:['tape','bike'],n:['cricket']},u_gchert:{wind:.25,crowd:.08,p:.08,ev:['bird','koel','creak'],n:['cricket','gecko']},u_ghome:{tick:1,crowd:.12,p:.04,ev:['creak'],n:['cricket']},u_gcase:{machine:.3,tick:1,p:.05,ev:['paper','creak'],n:['gecko']},
 u_bstone:{water:.35,machine:.12,p:.05,ev:['drip','creak'],n:['gecko']},u_bstub:{water:.3,wind:.12,p:.06,ev:['creak','drip'],n:['gecko']},u_btea:{water:.55,crowd:.12,p:.05,ev:['drip','dog'],n:['cricket','drip']},u_bgold:{hum:.35,tick:1,water:.15,p:.04,ev:['creak'],n:['gecko']},u_balley:{water:.6,hum:.25,wind:.15,p:.07,ev:['drip','dog'],n:['drip','cricket']},u_bcopy:{hum:.5,machine:.2,water:.2,p:.05,ev:['paper','click'],n:['gecko']},u_bnurse:{water:.25,wind:.1,p:.04,ev:['drip'],n:['cricket']},u_bcoop:{hum:.45,tick:1,p:.05,ev:['creak'],n:['gecko']},u_bfile:{water:.55,wind:.2,p:.05,ev:['drip','radio'],n:['cricket','drip']},u_b2548:{wind:.25,p:.09,ev:['bird','koel'],n:['cricket']},
 u_wdesk:{water:.35,tick:1,hum:.12,p:.05,ev:['drip','creak'],n:['gecko']},u_wroom:{hum:.45,water:.25,p:.07,ev:['click','drip'],n:['drip']},u_wshaft:{wind:.35,hum:.2,water:.15,p:.07,ev:['creak','drip'],n:['drip']},u_whall:{water:.45,wind:.2,hum:.12,p:.05,ev:['drip'],n:['gecko','drip']},u_w404:{water:.5,wind:.15,p:.05,ev:['drip'],n:['drip']},u_wcar:{machine:.3,water:.5,wind:.15,p:.05,ev:['drip'],n:['drip']},u_wroad:{water:.7,wind:.45,p:.06,ev:['drip'],n:['cricket','drip']},u_w2314:{wind:.2,hum:.25,p:.07,ev:['creak','click'],n:['drip']},u_wmun:{hum:.12,water:.15,p:.04,ev:['drip'],n:['gecko']},
 u_dpiern:{water:.55,wind:.4,crowd:.12,p:.05,ev:['creak','drip'],n:['drip','cricket']},u_dvroad:{water:.7,wind:.5,p:.06,ev:['drip','creak'],n:['drip']},u_ddark:{hum:.25,tick:1,p:.05,ev:['drip'],n:['drip']},u_dstore:{wind:.3,p:.06,ev:['creak','drip'],n:['creak']},u_dh43:{water:.55,wind:.25,p:.07,ev:['creak','drip'],n:['drip']},u_dhall:{water:.5,wind:.35,p:.06,ev:['creak','drip'],n:['creak']},u_dh7:{water:.5,wind:.25,p:.07,ev:['drip','creak'],n:['drip']},u_dq48:{crowd:.4,wind:.15,n:['cricket','dog']},u_dcnt48:{tick:1,crowd:.12,p:.05,ev:['paper'],n:['cricket']},u_ddawn48:{wind:.3,water:.1,n:['bird','cricket']},u_dr1248:{tick:1,wind:.1,n:['cricket']},
 u_dlobk:{wind:.4,water:.3,tick:1,p:.06,ev:['drip','creak'],n:['drip']},u_dstair:{wind:.35,water:.25,p:.06,ev:['creak','drip']},u_dstair48:{tick:1,wind:.15,p:.05,ev:['creak'],n:['cricket']},u_dlost:{wind:.2,water:.2,p:.05,ev:['drip','creak']},u_dver:{wind:.6,water:.6,p:.05,ev:['drip'],n:['drip']},u_doff:{wind:.3,water:.3,tick:1,p:.04,ev:['paper','drip']},u_dnsch:{wind:.4,water:.45,p:.05,ev:['drip','creak']},
 u_dfront48:{crowd:.15,wind:.3,n:['cricket','cricket','dog']},u_dtide:{water:.7,wind:.35,n:['drip','cricket'],d:['drip','bird']},u_lakev:{water:.2,wind:.55,n:['cricket','gecko'],d:['bird','koel']},u_dhead:{wind:.5,ev:['creak','drip'],d:['bird']},u_dsch:{wind:.45,ev:['drip','creak'],d:['bird']},u_dsch48:{wind:.15,n:['cricket','paper']},u_dwat:{wind:.4,ev:['bell'],n:['cricket'],d:['bird','koel']},u_dgate:{machine:.5,hum:.6,water:.4,ev:['drip','tick']},u_car:{traffic:.3,machine:.25,water:.2,p:.05,ev:['car','drip']},u_acct:{hum:.3,tick:1,p:.04,ev:['paper']},u_cook:{hum:.4,machine:.15,p:.05,ev:['sizzle']},u_back:{hum:.35,traffic:.35,n:['cricket','dog','drip']},u_veg:{hum:.3,machine:.6,traffic:.3,ev:['creak']},u_pipe:{hum:.6,water:.12,p:.06,ev:['drip','creak']},u_cell:{hum:.35,wind:.15,n:['bird','creak']},u_bend:{water:.75,wind:.5,traffic:.15},
 u_live:{hum:.6,water:.25,n:['cricket','drip','dog']},u_box:{water:.7,hum:.3,machine:.1,ev:['drip','creak','drip']},u_lot:{water:.6,wind:.4,traffic:.2,n:['dog','drip','drip']},u_alley:{water:.6,hum:.4,n:['drip','drip','cricket']},u_post:{water:.45,hum:.5,n:['radio','drip','dog']},u_open:{water:.6,wind:.4,n:['dog','drip']},u_tail:{water:.6,wind:.5,machine:.3,traffic:.4},
 u_cheer:{hum:.8,machine:.2,n:['gecko','cricket'],d:['bird']},u_yard:{wind:.35,traffic:.35,n:['cricket','dog'],d:['bird','car']},u_clinic:{hum:.8,p:.05,ev:['beep','beep','trolley']},
 u_anat:{hum:.6,p:.04,ev:['drip'],n:['gecko'],d:['bird'],tick:1},u_mgr:{hum:.35,wind:.2,n:['cricket','gecko'],d:['bird','koel'],tick:1},u_gen:{machine:.9,hum:.7,ev:['drip']},u_cold:{hum:1,machine:.35,ev:['drip','drip'],tick:1},
 u_dock:{water:.35,wind:.3,hum:.4,ev:['drip','drip'],n:['cricket','thunder'],d:['car']},u_temple:{wind:.4,crowd:.12,ev:['bell'],n:['cricket'],d:['bird','koel']},u_regis:{hum:.6,crowd:.12,n:NT,d:DY,tick:1},u_care:{wind:.45,ev:['bell'],n:['cricket','gecko'],d:['bird','koel']},
 // หอสมุดกลางคืน เพจรู้ก่อน วันรับปริญญา
 u_hall:{hum:.7,p:.04,ev:['tick','steps2'],tick:1},u_slot:{hum:.6,machine:.35,ev:['trolley','drip']},u_read:{hum:.3,wind:.35,n:['cricket','gecko'],d:['bird'],tick:1},u_stack:{hum:.8,wind:.2,p:.05,ev:['steps2','trolley','drip']},
 u_spiral:{wind:.5,p:.05,ev:['steps2'],n:['gecko'],d:['bird'],tick:1},u_ctrl:{hum:1,machine:.2,ev:['beep','radio'],tick:1},u_rare:{hum:.9,machine:.15,p:.04,ev:['beep','drip']},u_nook:{hum:.2,wind:.35,n:['cricket','gecko'],d:['bird']},
 u_409:{hum:.5,machine:.12,n:['cricket','gecko'],d:['bird']},u_stop:{wind:.45,water:.25,traffic:.15,n:['cricket','cricket','gecko'],d:['bird','koel']},u_depot:{hum:.8,machine:.35,ev:['drip','radio']},u_track:{wind:.7,n:['cricket','cricket','gecko'],d:['bird','koel']},
 u_fire:{hum:.7,wind:.25,p:.05,ev:['steps2','drip'],n:['gecko'],d:['bird']},u_copy:{machine:.7,hum:.6,ev:['beep','trolley'],n:NT,d:DY},u_radio:{hum:.7,crowd:.08,p:.05,ev:['radio','radio']},
 u_conv:{hum:.5,wind:.15,p:.04,ev:['steps2','tick']},u_cerem:{crowd:.7,hum:.4,ev:['bell']},u_under:{hum:.7,machine:.3,p:.05,ev:['drip','steps2','lift']},u_fund:{wind:.5,n:['cricket','gecko'],d:['bird','koel']},
 u_burn:{wind:1,machine:.7,crowd:.4,p:.08,ev:['sizzle','sizzle']},u_gown:{machine:.45,hum:.3,n:['cricket'],d:['bird'],tick:1},u_lawn:{wind:.4,crowd:.3,traffic:.15,n:['cricket'],d:['bird','koel']},u_501:{hum:.35,wind:.2,n:['cricket','gecko'],d:['bird'],tick:1},
 h_ward:{hum:.7,wind:.15,p:.045,ev:['beep','beep','trolley','steps2']},h_desk:{hum:.8,tick:1,p:.04,ev:['beep','lift','trolley','steps2']},h_med:{hum:1,machine:.12,p:.035,ev:['drip','trolley']},h_room7:{hum:.6,traffic:.15,p:.055,ev:['beep']},
 h_stair:{wind:.45,hum:.2,p:.04,ev:['drip','steps2','lift']},h_lobby:{hum:.6,machine:.18,p:.035,ev:['lift','trolley','steps2']},h_park:{wind:.25,machine:.3,p:.045,ev:['drip','drip','car']},h_linen:{hum:.8,p:.03,ev:['trolley','steps2','lift']},h_doc:{hum:.7,tick:1,p:.025,ev:['trolley','lift']}};
FX.steps2=t=>{for(let i=0;i<4;i++)noise(t+i*.55,.07,.03-i*.005,'lowpass',300)};
// ทำนองบางเบาแบบดีดสาย ห้าเสียง: วลีสั้น ๆ ทุกราวครึ่งนาที เงียบเมื่อถูกจับตาสูง ฉากตึงเครียด หรือในมินิเกม
const SC=[220,261.6,293.7,329.6,392,440,523.3],PH=[[0,3,4,3],[4,3,1,0],[2,3,5,4,3],[0,1,3,1],[5,4,3,1,0]];
function phrase(t){const p=PH[pn++%PH.length],m=st.night?1:1.5;p.forEach((n,i)=>{const at=t+i*.62+(i%2)*.05;tone('triangle',SC[n]*m,0,at,1.5,.03,1500);tone('sine',SC[n]*m*2,0,at,.5,.009);if(!i)tone('sine',SC[n]*m/2,0,at,2.4,.028)})}
// เสียงที่ผูกกับภาพเคลื่อนไหว (alive.js) ดังเฉพาะตอนเปิดเสียงฉากอยู่
function scenic(n){if(st.on&&!st.mg&&(typeof document==='undefined'||!document.hidden))play(n)}
function play(n){if(!ac||muted||!FX[n])return;try{FX[n](ac.currentTime+.02)}catch(e){}}
function ambient(s){st=s||st;if(!ac)return;const t=ac.currentTime;
  rainG.gain.setTargetAtTime(st.on&&st.night?(st.open?.11:.05):0,t,.6);rainF.frequency.setTargetAtTime(st.open?3800:650,t,.4);
  const c=st.on?SCN[st.scene]||{}:{};
  Object.keys(L).forEach(k=>L[k].gain.setTargetAtTime((c[k]||(k==='traffic'&&c.rail?c.rail*.75:0))*VOL[k],t,.7));
  droneG.gain.setTargetAtTime(st.on?Math.min(.16,(st.heat||0)/100*.14+(st.tense?.05:0)):0,t,.8)}
function tickAmb(){if(!ac||muted||!st.on||document.hidden)return;const t=ac.currentTime+.02,c=SCN[st.scene]||{};bar++;
  if(!st.mg){if(c.tick&&bar%2===0)FX.tick(t);if(c.rail&&bar%3===0)[0,.15,.5,.65].forEach((d,i)=>thump(t+d,(i%2?.030:.045)*c.rail,170));// ล้อข้ามรอยต่อราง

    const E=[...(c.ev||[]),...((st.night?c.n:c.d)||[])];if(E.length&&Math.random()<(c.p||.085))FX[E[Math.random()*E.length|0]](t);
    if(bar%62===14&&!(st.heat>=50||st.tense))phrase(t)}
  if(st.night&&(st.heat>=50||st.tense)){if(++beat%2===0){thump(t,.22,120);thump(t+.17,.15,120)}}}
function toggle(){muted=!muted;try{localStorage.setItem('dormcase_mute',muted?'1':'0')}catch(e){}if(ac)master.gain.setTargetAtTime(muted?0:.8,ac.currentTime,.05);return muted}
document.addEventListener('visibilitychange',()=>{if(!ac)return;try{document.hidden?ac.suspend():ac.resume()}catch(e){}});
return{unlock,play,scenic,scenes:Object.keys(SCN),names:Object.keys(FX),ambient,toggle,get muted(){return muted}};
})();
