// เสียงทั้งหมดสังเคราะห์ด้วย WebAudio ไม่มีไฟล์เสียง: SFX.play(name), SFX.ambient(state)
window.SFX=(function(){
let ac=null,master,rainG,rainF,droneG,muted=false,st={on:false},beat=0,bird=0,noiseBuf;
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
 creak:t=>{tone('sawtooth',180,240,t,.7,.07,900);tone('sawtooth',250,170,t+.75,.5,.06,900)},
 power:t=>{tone('sawtooth',240,28,t,1.1,.22,700);noise(t,.05,.3,'highpass',1000);
   for(let i=0;i<4;i++)thump(t+1.6+i*.6,.36);tone('square',820,860,t+4.2,.25,.035,1800);tone('square',860,800,t+4.6,.3,.035,1800)},
 sting:t=>{[110,116.5,164.8].forEach(f=>tone('sawtooth',f,f*.97,t,1.3,.1,900));thump(t,.5)},
 ring:t=>{for(let i=0;i<2;i++){tone('sine',440,0,t+i*.5,.3,.07);tone('sine',480,0,t+i*.5,.3,.07)}},
 win:t=>[523,659,784,1047].forEach((f,i)=>tone('triangle',f,0,t+i*.16,.6,.12)),
 lose:t=>[220,207.6,174.6,130.8].forEach((f,i)=>tone('sawtooth',f,0,t+i*.3,.9,.09,600))
};
function play(n){if(!ac||muted||!FX[n])return;try{FX[n](ac.currentTime+.02)}catch(e){}}
function ambient(s){st=s||st;if(!ac)return;const t=ac.currentTime;
  rainG.gain.setTargetAtTime(st.on&&st.night?(st.open?.11:.05):0,t,.6);rainF.frequency.setTargetAtTime(st.open?3800:650,t,.4);
  droneG.gain.setTargetAtTime(st.on?Math.min(.16,(st.heat||0)/100*.14+(st.tense?.05:0)):0,t,.8)}
function tickAmb(){if(!ac||muted||!st.on)return;const t=ac.currentTime+.02;
  if(st.night&&(st.heat>=50||st.tense)){if(++beat%2===0){thump(t,.22,120);thump(t+.17,.15,120)}}
  else if(!st.night&&st.open&&Math.random()<.12){const f=2200+Math.random()*900;tone('sine',f,f*1.25,t,.07,.03);tone('sine',f*1.1,f*1.4,t+.1,.06,.025)}}
function toggle(){muted=!muted;try{localStorage.setItem('dormcase_mute',muted?'1':'0')}catch(e){}if(ac)master.gain.setTargetAtTime(muted?0:.8,ac.currentTime,.05);return muted}
return{unlock,play,ambient,toggle,get muted(){return muted}};
})();
