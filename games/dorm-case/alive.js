// ชีวิตในฉาก (ALIVE.scene) และการกะพริบตาของตัวละคร (ALIVE.eyes) · พิกัดฉากเป็นพิกเซลของภาพ 320x192 · t = จังหวะละ 110 ms
// ทุกอย่างเป็นบรรยากาศล้วน ห้ามใส่สิ่งที่อ่านเป็นหลักฐานหรือใบ้ตัวคนร้าย และไม่วาดในมินิเกม (scenes.js เรียกเฉพาะภาพหลักของหน้า)
window.ALIVE=(function(){
let g,im,t,night,id,cache={};
const PI=Math.PI,R=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
const hash=(a,b)=>{let h=(a*374761393+b*668265263)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)%1000};
const sfx=n=>{if(window.SFX&&SFX.scenic)SFX.scenic(n)};
let last=-1;const once=(p,at,n)=>{if(t!==last&&t%p===at)sfx(n)};
function glow(x,y,r,c,a){const q=g.createRadialGradient(x,y,1,x,y,r);q.addColorStop(0,`rgba(${c},${a.toFixed(3)})`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)}
const W='255,214,140',C='190,225,255',RD='255,70,60';
const SUN={u_dorm:1,u_laundry:1,u_canteen:1,u_dock:1,u_care:1,u_temple:1,u_stop:1,u_track:1,u_fund:1,u_lawn:1,ext:1,booth:1,lot:1,nuanh:1,market:1,stair:1};// ฉากกลางแจ้งที่มีภาพกลางวัน: โคมไม่เรืองตอนกลางวัน
const lamp=(x,y,r,c,a)=>()=>(night||!SUN[id])&&glow(x,y,r||34,c||W,(a||.16)*(1+.22*Math.sin(t/6+x)+.1*Math.sin(t/1.7+y)));
// หลอดไฟเก่า: หรี่ลงสั้น ๆ นาน ๆ ครั้ง ไม่กะพริบถี่
const tube=s=>()=>{const k=t/6|0,h=hash(k,s||1);if(h<26)R(0,0,320,192,'rgba(2,4,16,'+(t%6<2?.3:.14)+')')};
const led=(x,y,c,p,w)=>()=>{if((t+x)%(p||14)<(p||14)/2){R(x,y,w||2,w||2,`rgb(${c})`);glow(x+1,y+1,6,c,.4)}};
const pulse=(x,y,w,h,c,a,p)=>()=>R(x,y,w,h,`rgba(${c},${(a*(.5+.5*Math.sin(t/(p||9)))).toFixed(3)})`);
const buzz=(x,y,w,h,s)=>()=>{const k=hash(t>>1,s||x);if(hash(t/22|0,x)<260&&k<420)R(x,y,w,h,'rgba(10,8,24,.5)')};
const steam=(x,y,n,c)=>()=>{for(let i=0;i<(n||5);i++){const q=((t+i*8)%40)/40;R(x+Math.sin(t/7+i*2)*(1+q*4),y-q*24,q<.4?2:3,q<.4?2:3,`rgba(${c||'235,235,240'},${(.42*(1-q)).toFixed(3)})`)}};
const moths=(x,y,r)=>()=>{if(!night)return;for(let i=0;i<4;i++)R(x+Math.sin(t/(3+i)+i*2)*(r||12)*(1-.12*i),y+Math.cos(t/(4.1-i*.5)+i)*(r||12)*.6,1,1,'rgba(255,244,205,.85)')};
const drip=(x,a,b,s)=>()=>{const p=(t+(s||0))%46;if(p<9)R(x,a+(b-a)*(p/9)*(p/9),1,3,'rgba(190,220,255,.75)');else if(p<14)g.strokeStyle='rgba(190,220,255,.5)',g.beginPath(),g.ellipse(x,b+2,(p-8)*1.5,(p-8)*.5,0,0,7),g.stroke()};
const ripple=(y0,y1,n,x0,x1)=>()=>{if(!night&&!WET[id])return;for(let i=0;i<n;i++){const k=(t+i*3)>>2,p=(t+i*3)&3,x=(x0||0)+hash(i,k)/1000*((x1||320)-(x0||0)),y=y0+hash(i+50,k)/1000*(y1-y0);R(x-p,y,p*2+1,1,`rgba(190,210,245,${.4-p*.09})`)}};
const water=(y0,y1,a,x0,x1)=>()=>{x0=x0||0;x1=x1||320;for(let y=y0;y<y1;y+=2){const o=Math.round(Math.sin(y*.55+t*.22)*(a||1.4));if(o)g.drawImage(im,x0,y,x1-x0,2,x0+o,y,x1-x0,2)}};
const shine=(y0,y1,x0,x1)=>()=>{for(let i=0;i<7;i++){const k=(t+i*11)/14|0,x=x0+hash(i,k)/1000*(x1-x0),y=y0+hash(i+9,k)/1000*(y1-y0);R(x,y,5+i%4*2,1,'rgba(255,240,200,'+(.32*Math.sin(((t+i*11)%14)/14*PI)).toFixed(3)+')')}};
const sway=(x,y,w,h,a,up)=>()=>{for(let i=0;i<h;i+=3){const f=up?i/h:1-i/h,o=Math.round(Math.sin(t*.11+i*.05)*a*f);if(o)g.drawImage(im,x,y+i,w,Math.min(3,h-i),x+o,y+i,w,Math.min(3,h-i))}};
const fan=(x,y,w,h)=>()=>{if((t>>1)&1){g.save();g.translate(x*2+w,0);g.scale(-1,1);g.drawImage(im,x,y,w,h,x,y,w,h);g.restore()}};
const clock=(x,y,r)=>()=>{const a=new Date().getSeconds()/60*2*PI-PI/2;for(let i=0;i<r;i++)R(x+Math.cos(a)*i,y+Math.sin(a)*i,1,1,'#d5472f')};
// ไฟเมือง: หาจุดสว่างของภาพเองครั้งเดียว แล้วให้บางดวงดับสลับกัน
// เอฟเฟกต์ที่ขึ้นเฉพาะกลางคืน
const atNight=f=>()=>{if(night)f()};
const city=(x,y,w,h,n)=>()=>{const key=id+(night?'n':'d');let P=cache[key];if(!P){P=cache[key]=[];try{const c=document.createElement('canvas');c.width=w;c.height=h;const q=c.getContext('2d');q.drawImage(im,x,y,w,h,0,0,w,h);const d=q.getImageData(0,0,w,h).data,B=[];
   for(let i=0;i<w*h;i++)if(d[i*4]+d[i*4+1]+d[i*4+2]>470)B.push(i);for(let i=0;i<n&&B.length;i++){const b=B[(i*7919+13)%B.length];P.push([x+b%w,y+(b/w|0)])}}catch(e){}}
  if(night)P.forEach((p,i)=>{if(hash(i,(t+i*5)/34|0)<380)R(p[0],p[1],2,2,'#1b2750')})};
const win=L=>()=>{if(!night)return;L.forEach((r,i)=>{if(hash(i+3,(t+i*31)/130|0)<240)R(r[0]-1,r[1]-1,r[2]+1,r[3]+1,'rgba(26,32,62,.84)')})};
// เงาคนเดินผ่านหลังหน้าต่าง
const passby=L=>()=>{if(!night)return;const n=t/170|0,p=t%170,r=L[n%L.length];if(p>34)return;g.save();g.beginPath();g.rect(r[0],r[1],r[2],r[3]);g.clip();const x=r[0]-6+(r[2]+12)*p/34,s=Math.max(3,r[3]*.3);R(x-s/2,r[1]+r[3]*.22,s,s,'rgba(48,22,16,.8)');R(x-s*.9,r[1]+r[3]*.22+s,s*1.8,r[3],'rgba(48,22,16,.8)');g.restore()};
function catAt(x,y,d,sit,c){g.save();g.translate(Math.round(x),Math.round(y));if(d<0)g.scale(-1,1);const s=t%6<3;
  if(sit){R(-3,-8,6,8,c);R(-1,-12,6,5,c);R(-1,-14,2,2,c);R(3,-14,2,2,c);R(-7-(t%16<8?1:0),-2,5,2,c)}
  else{R(-6,-7,11,4,c);R(4,-10,5,5,c);R(4,-12,2,2,c);R(7,-12,2,2,c);R(-8,-11-(t%8<4?1:0),2,6,c);R(s?-6:-4,-3,2,3,c);R(s?3:1,-3,2,3,c)}
  if(t%40>2)R(sit?3:7,sit?-10:-8,1,1,night?'#f4d64a':'#24301c');g.restore()}
const cat=(x0,x1,y,p,c)=>()=>{const q=t%p,L=x1-x0,k=L/.9;if(q<k)catAt(x0+q*.9,y,1,0,c);else if(q<k+90)catAt(x1,y,1,1,c);else if(q<k*2+90)catAt(x1-(q-k-90)*.9,y,-1,0,c)};
const sitcat=(x,y,c)=>()=>catAt(x,y,1,1,c);
const birds=y=>()=>{if(night)return;const p=t%260;if(p>170)return;for(let i=0;i<4;i++){const x=-10+p*2.1-i*9,yy=y+Math.sin(p/14+i)*3+i%2*5,f=(t+i)%4<2;R(x,yy,1,1,'#26313c');R(x-2,yy-(f?1:-1),2,1,'#26313c');R(x+1,yy-(f?1:-1),2,1,'#26313c')}};
// มอเตอร์ไซค์ผ่านหน้าหอ (หันซ้าย) k ดำ h หมวก v กระจกหมวก s เสื้อ p กางเกง r ตัวรถ g โลหะ w ไฟหน้า e ไฟท้าย
const BK=['.........hhhh...........','........hhhhhh..........','........vvhhhh..........','........vvhhhh..........','.........hhhh...........','........sssssss.........','.......ssssssss.........','..k...sssssssss.........','..kkssss.sssssss........','..rr.....sssssss........','.wrr....ppppppp.kkkk....','.wrrr..pppppppkkkkkkee..','..rrrr.pp.rrrrrrrrrree..','..grrrrpprrrrrrrrrr.....','.kkkkrrpprrrggkkkkk.....','kkggkkrppppggkkggkk.....','kkgkggkgkkkggkkkgkgkk...','kkggkk.......kkggkk.....','.kkkk.........kkkk......'];
const bike=(y,p,at)=>()=>{once(p,at,'bike');const q=t%p-at;if(q<0||q>70)return;const x=Math.round(330-q*6),y0=y-19-(q>>1)%2,L={k:'#0d1018',h:night?'#8f3a34':'#c24a3e',v:'#1c2836',s:night?'#33466a':'#4d74a8',p:night?'#1d2434':'#38445c',r:night?'#4a5668':'#7e8c9c',g:'#59626e',w:'#fff3c4',e:'#ff4538'};
  if(night){const G=g.createLinearGradient(x,0,x-80,0);G.addColorStop(0,'rgba(255,236,170,.34)');G.addColorStop(1,'rgba(255,236,170,0)');g.fillStyle=G;g.beginPath();g.moveTo(x+1,y0+10);g.lineTo(x-80,y+5);g.lineTo(x-80,y-12);g.fill()}
  BK.forEach((r,j)=>{for(let i=0;i<r.length;i++)if(L[r[i]])R(x+i,y0+j,1,1,L[r[i]])});
  if(night){glow(x+1,y0+11,11,'255,240,190',.6);glow(x+21,y0+11,8,RD,.5)}};
const walkers=n=>()=>{const V=['58,38,58','40,48,84','74,44,40','44,60,58','66,58,86'];const A=[];for(let i=0;i<n;i++){const p=((t+i*97)%(300+i*40))/(300+i*40),z=i%2?p:1-p;A.push([z,i])}
  A.sort((a,b)=>a[0]-b[0]).forEach(([z,i])=>{const zz=z*z,h=8+zz*40,y=113+zz*62,x=165+(i%2?-1:1)*(3+zz*30)+(i-2)*zz*6,w=Math.max(2,h*.26),s=Math.floor((t+i*3)/3)%2,a=Math.min(1,z*6,(1-z)*9),c=`rgba(${V[i%5]},${(.95*a).toFixed(2)})`,l=Math.max(1,w*.36);
   R(x-w*.32,y-h,Math.max(2,w*.66),Math.max(2,h*.17),c);R(x-w/2,y-h*.82,w,h*.44,c);R(x-w*.4+(s?0:w*.1),y-h*.4,l,h*(s?.4:.34),c);R(x+w*.05,y-h*.4,l,h*(s?.34:.4),c)})};
const cars=()=>()=>{const one=(p,at,red)=>{const q=((t+at)%p)/60;if(q>1)return;const k=red?1-q:q,z=k*k,x=60+z*280,y=(red?146:150)+z*(red?14:26),s=1+z*4,c=red?RD:'240,245,255';glow(x,y,6+z*22,c,.7);R(x-s,y,s,s,`rgb(${c})`);R(x+s*2,y,s,s,`rgb(${c})`);for(let j=0;j<5;j++)R(x-s+(j%2),y+6+j*4,s*3,1,`rgba(${c},${.3-j*.05})`)};one(150,0,0);one(210,80,1);once(150,8,'car')};
const plane=y=>()=>{const x=t*.55%420-20;if(night&&t%12<5)R(x,y,2,2,t%24<12?'#ff6a5c':'#fff')};
const doorshade=(x0,x1,y)=>()=>{R(x0,y,x1-x0,1,'rgba(255,214,140,.5)');const p=(t+380)%520;if(p<60){const x=x0+(x1-x0)*p/60;R(x-3,y,3,1,'#120a10');R(x+3,y,3,1,'#120a10')}};
const flash=()=>()=>{const p=(t+300)%410;if(p===0&&t!==last)sfx('thunder');if(p<2||p===4)R(0,0,320,192,'rgba(196,212,255,'+(p===0?.26:.13)+')')};
const flies=(x,y,w,h,n)=>()=>{if(night)for(let i=0;i<n;i++){const a=Math.sin(t/9+i*1.9);if(a>0)R(x+(Math.sin(t/31+i*2.2)*.5+.5)*w,y+(Math.cos(t/27+i*1.3)*.5+.5)*h,1,1,`rgba(214,255,130,${a.toFixed(2)})`)}};
const drum=(x,y,r)=>()=>{for(let i=0;i<3;i++){const a=t*.5+i*2.1;R(x+Math.cos(a)*r*.55-2,y+Math.sin(a)*r*.55-2,4,4,['rgba(214,120,110,.55)','rgba(120,170,220,.55)','rgba(235,225,200,.5)'][i])}g.strokeStyle='rgba(220,240,255,.35)';g.beginPath();g.arc(x,y,r*.8,t*.5,t*.5+1);g.stroke()};
const film=(x,y,w,h)=>()=>{R(x,y,w,h,`rgba(${hash(t>>2,5)<500?'16,40,44':'255,255,235'},${(.05+hash(t>>1,2)/7000).toFixed(3)})`);R(x+hash(t>>3,8)/1000*w,y,1,h,'rgba(20,30,30,.25)')};
const flame=(x,y)=>()=>{const f=hash(t,1)%3;R(x-1,y-4-f,3,5+f,'#ffd56a');R(x,y-2,1,3,'#fff6cf');glow(x,y,46,'255,150,70',.2+f*.03)};
const jit=(x,y,w,h)=>()=>{if(t&1)g.drawImage(im,x,y,w,h,x,y-1,w,h)};
// หอผู้ป่วย: แสงไฟรถข้างนอกกวาดผ่านช้า ๆ (ไม่มีเงาคน) และแสงจอเครื่องมือ
const sweep=(x,y,w,h,p,off)=>()=>{const q=(t+(off||0))%p;if(q>60)return;g.save();g.beginPath();g.rect(x,y,w,h);g.clip();const a=.2*Math.sin(q/60*PI),cx=x-30+(w+60)*q/60,G=g.createLinearGradient(cx-26,0,cx+26,0);G.addColorStop(0,'rgba(255,236,190,0)');G.addColorStop(.5,`rgba(255,236,190,${a.toFixed(3)})`);G.addColorStop(1,'rgba(255,236,190,0)');g.fillStyle=G;g.fillRect(cx-26,y,52,h);g.restore()};
const trace=(x,y,w,c)=>()=>{for(let i=0;i<w;i++){const k=(i+t)%14,d=k===3?-4:k===4?3:0;R(x+i,y+d,1,1,`rgba(${c},${(.25+.6*i/w).toFixed(2)})`)}};
const WET={flood:1,ledge:1,rooftarp:1,gen:1};
const EXTW=[[192,38,17,19],[170,51,11,10],[153,53,10,11],[137,59,9,8],[124,59,7,11],[107,68,8,7],[95,71,7,7],[170,73,11,16],[153,78,10,13],[137,80,9,14],[122,83,9,13],[107,87,8,11],[95,89,7,11],[299,98,10,12],[170,102,11,15],[257,103,8,11],[153,105,10,13],[122,108,9,13],[107,110,8,12],[95,112,7,11],[95,135,7,12],[107,135,8,13]];
const F={
 ext:[win(EXTW),passby([[192,38,17,19],[170,73,11,16],[137,80,9,14],[122,83,9,13]]),lamp(157,126,44),moths(157,126),shine(166,190,110,250),cat(6,66,131,520,'#151320'),bike(180,430,45),birds(22),ripple(164,190,9,100)],
 ext06:[sway(94,70,18,15,1.5,1),sway(94,111,18,15,1.5,1),sway(165,110,20,16,1.7,1),sway(217,111,18,15,1.5,1),birds(18),bike(184,520,120)],
 park:[passby([[42,24,36,40],[172,24,36,40]]),led(33,102,'120,255,170',70,1),sway(188,158,12,14,1.2,1),sway(136,158,12,12,1.1,1),cat(96,232,131,640,'#d08a3c'),flies(0,96,320,50,6),ripple(130,188,8)],
 shop:[pulse(89,62,67,14,'255,250,200',.3,11),buzz(251,23,14,32),pulse(213,86,28,76,'200,235,255',.14,7),steam(170,108,4),moths(128,66,18),sitcat(66,163,'#e2dccb'),shine(178,190,80,250)],
 market:[walkers(5),steam(60,112),steam(76,112),steam(232,112),steam(248,112),lamp(62,78,46),lamp(240,78,46),buzz(202,40,14,22),buzz(131,54,9,18,7),shine(130,188,95,230),ripple(128,188,7,90,230)],
 booth:[lamp(55,22,44,C,.26),moths(55,24),led(184,47,RD,18),pulse(122,72,34,56,'120,190,255',.12,3),flies(200,110,110,50,5),birds(24),ripple(176,190,8)],
 roof:[city(0,55,228,55,60),led(89,60,RD,22),led(198,64,RD,26),plane(18),birds(36),ripple(168,190,8,60,230)],
 ledge:[city(0,62,320,44,70),sway(0,105,23,24,1.6),sway(272,105,26,24,1.6),ripple(150,190,12),flash()],
 stair:[win([[68,72,22,34],[250,72,22,34],[68,152,22,34]]),lamp(313,76,40),moths(306,76),cat(98,226,102,700,'#1a1626')],
 lot:[lamp(183,76,30),lamp(237,76,30),moths(183,80),moths(237,80),birds(14),flies(0,110,30,30,3),ripple(140,190,8)],
 under:[cars(),led(192,120,RD,30,4),led(204,120,RD,30,4),lamp(240,48,36,C,.24),lamp(164,80,24,C,.2),moths(240,50),shine(158,190,120,310)],
 tank:[drip(224,60,118),lamp(110,157,16),lamp(253,157,16),plane(14),birds(16),pulse(250,140,18,30,'255,190,120',.2)],
 nuanh:[win([[120,50,28,24],[180,50,28,24]]),passby([[180,50,28,24],[119,103,31,30]]),lamp(168,100,36),moths(168,102),birds(14),cat(200,300,167,600,'#3a3036')],
 wat:[flame(109,132),steam(109,126,6,'210,205,215'),flies(0,60,320,90,8),birds(12)],
 flood:[water(174,192,2),lamp(177,105,40),lamp(177,140,34),passby([[116,26,22,17],[195,26,21,17],[193,143,23,18]]),ripple(176,190,12),flash()],
 blackout:[pulse(156,149,16,28,'10,10,40',.45,4),lamp(187,158,26),passby([[188,82,8,16],[104,46,10,18]]),flies(0,130,320,40,4)],
 rooftarp:[sway(8,24,82,30,1.1,1),win([[140,28,6,5],[272,44,5,6],[218,90,5,5],[266,150,5,6]]),lamp(74,84,34),ripple(90,150,9,20,180),flash()],
 gen:[led(181,96,'120,255,140',18,1),jit(153,80,64,76),flash(),ripple(110,170,12,70,250),drip(60,90,150)],
 corr:[lamp(160,10,60),tube(3),sway(178,112,36,34,1.3),doorshade(137,182,137)],
 office:[lamp(159,34,58),clock(117,60,8),pulse(104,100,14,18,'150,210,255',.16,5),tube(5)],
 oatoff:[lamp(198,66,62,W,.2),city(49,59,109,45,30)],
 oldoff:[jit(203,86,20,26),steam(167,102,3),lamp(156,60,80,'255,236,180',.12)],
 util:[lamp(96,36,52),led(146,90,RD,16),led(170,90,'255,170,60',22),led(146,121,'90,220,120',12),led(170,121,RD,26),steam(114,120,4),drip(238,60,176,20),tube(9)],
 station:[fan(130,0,60,21),tube(11),clock(219,83,3)],
 clinic:[pulse(198,41,29,18,'170,255,200',.3,12),lamp(127,40,48,C,.16),tube(13)],
 coop:[clock(166,61,8),pulse(174,30,94,5,'255,246,210',.25,9),tube(73),sway(90,82,12,22,1),shine(178,190,60,250)],
 copy:[lamp(161,40,80,C,.14),tube(15),pulse(12,96,20,20,'170,230,255',.2,4),pulse(224,86,36,3,'210,255,235',.7,6)],
 laundry:[drum(85,119,20),drum(197,119,20),tube(17),led(121,82,'90,220,120',10),led(66,82,RD,16),steam(256,100,3)],
 kitchen:[steam(125,76,6),steam(171,95,4),steam(191,93,4),lamp(130,34,60)],
 mailrow:[moths(160,38,10),shine(168,186,50,240),tube(19),tube(23),lamp(160,36,70,C,.12)],
 post:[lamp(231,58,52),tube(79),shine(176,184,190,240),doorshade(12,56,170),moths(231,60,9)],
 study:[lamp(72,88,26),lamp(284,90,20),steam(94,105,2),shine(160,186,130,250),sway(303,0,17,190,1.4,1),pulse(48,100,18,16,'150,190,255',.18,5)],
 r104:[buzz(146,60,64,48),shine(170,188,60,260),moths(160,44,8),lamp(160,42,54),steam(222,126,2)],
 r204:[doorshade(8,60,172),shine(170,188,90,230),lamp(161,38,52),sway(66,80,36,60,1.2),lamp(138,80,24)],
 r303:[sway(168,3,37,98,2,1),led(60,88,'90,220,120',24),sway(268,48,44,72,1,1)],
 r404:[pulse(214,38,46,76,'205,232,255',.12,13),shine(150,184,90,200),tube(29),drip(130,30,170,9)],
 cinema:[film(96,29,128,70),pulse(96,29,128,70,'200,255,235',.06,3),shine(132,160,150,172)],
 hall:[tube(31),pulse(152,10,18,8,'235,240,255',.3,11),shine(130,180,136,184),pulse(111,52,97,46,'255,255,255',.08,6)],
 faculty:[steam(145,92,2),shine(168,186,60,260),lamp(161,34,60),pulse(87,82,30,22,'255,255,255',.2,5),pulse(205,82,31,22,'255,255,255',.2,7)],
 band:[lamp(107,38,40,'255,120,90',.24),lamp(159,38,40,'255,190,120',.22),lamp(211,38,40,'255,120,90',.24),led(46,81,RD,12),led(216,92,'90,220,120',9)],
 gold:[fan(135,4,50,32),pulse(201,62,32,11,'255,210,120',.45,8),pulse(50,2,32,42,'255,120,90',.3,10),shine(80,160,10,120),shine(80,150,190,315)],
 board:[city(38,55,244,54,60),led(88,37,RD,24),led(192,56,RD,30),lamp(160,20,70,W,.08)],
 firm:[pulse(114,11,94,6,'255,226,160',.25,10),lamp(5,62,20),lamp(315,62,20),shine(168,186,40,280),sway(5,88,40,44,1.1),sway(272,88,40,44,1.1),lamp(109,106,34),lamp(211,106,34)],
 court:[fan(0,3,40,24),fan(279,3,40,24),lamp(29,66,22),lamp(290,66,22),clock(290,106,5)],
 cell:[lamp(161,44,50,C,.12),tube(37),drip(60,20,168),drip(262,20,168,21)],
 visit:[tube(41),led(25,122,'150,255,190',22,1),led(159,122,'150,255,190',30,1),led(228,122,'150,255,190',26,1),shine(180,190,20,300),lamp(160,14,60,C,.12)],
 carpark:[tube(83),pulse(196,66,28,5,'225,240,255',.3,8),led(195,120,'255,240,200',60,1),tube(43),lamp(222,68,40,C,.14),drip(250,70,150)],
 archive:[shine(160,182,70,250),moths(160,24,10),lamp(160,20,70,C,.12),tube(47)],
 landoff:[tube(53),pulse(44,111,8,7,'160,220,255',.35,7),pulse(100,111,8,7,'160,220,255',.35,9),pulse(174,111,8,7,'160,220,255',.35,8),shine(168,190,10,310),shine(176,190,200,240)],
 lobby:[water(120,192,1.3),lamp(147,36,58),led(224,69,RD,18),drip(100,10,140)],
 store:[water(129,192,1.6),lamp(184,16,50),drip(204,60,126),drip(60,20,126,18)],
 stairw:[pulse(155,0,95,96,'235,250,230',.05,12),water(147,192,1.8),shine(150,176,110,220),drip(130,20,150)],
 shelter:[lamp(45,65,36),sway(82,50,21,36,1.3,1),sway(108,50,23,30,1.3,1),water(144,178,1.4,174,232)],
 // แฟ้มลับ: หอผู้ป่วยกลางคืน
 h_ward:[lamp(161,19,56,C,.2),lamp(161,53,34,C,.16),tube(57),sway(20,42,42,96,1.3,1),sway(262,42,40,96,1.3,1),led(182,97,'90,220,120',26),pulse(156,68,9,6,'170,255,200',.35,8)],
 h_desk:[lamp(137,83,30,W,.2),lamp(188,87,28,W,.2),lamp(160,46,50,C,.1),tube(59),pulse(148,86,26,17,'130,200,255',.22,5),trace(151,93,20,'120,240,170'),led(171,101,'90,220,120',30,1)],
 h_med:[lamp(160,20,50,C,.2),tube(61),led(169,79,RD,24),led(174,79,'255,190,80',36),drip(260,101,110),pulse(134,58,52,90,C,.07,12)],
 h_room7:[city(104,86,114,28,34),led(165,86,RD,28),sway(86,44,19,72,1.2,1),sway(218,44,26,84,1.2,1),sweep(58,4,206,30,230,40),trace(75,87,7,'120,240,170'),lamp(157,10,30,C,.12)],
 h_stair:[lamp(160,38,44,'215,255,215',.2),tube(63),moths(160,44,13),led(212,91,RD,30),drip(214,156,177),drip(98,44,167,23)],
 h_lobby:[lamp(160,70,52,C,.14),steam(113,80,4),steam(123,80,3),led(232,55,RD,28),buzz(105,61,110,3,29),water(143,190,.8),sweep(0,140,320,52,260,0)],
 h_park:[lamp(160,42,52,C,.2),tube(67),buzz(132,36,57,6,43),sweep(34,58,252,100,210,30),drip(91,48,160),drip(272,34,150,19),moths(160,46,16)],
 h_linen:[lamp(160,18,40,C,.22),tube(71),pulse(138,26,46,44,C,.08,11),moths(160,30,15),sway(52,134,14,30,.7)],
 h_doc:[lamp(67,80,34,W,.2),steam(68,108,4),tube(73),moths(67,86,11),sweep(232,56,88,90,310,120)],
 // ซีซั่น 2 หอเจ็ด: บรรยากาศอย่างเดียว พิกัดตามภาพ bg/u_*.png (ครึ่งหนึ่งของพิกเซลจริง) ส่วนที่ขยับใหญ่ ๆ เช่นผ้า ไอน้ำ พัดลม อยู่ในแถบ u_*_a.png (STRIP ใน scenes.js)
 u_dorm:[lamp(268,74,34),moths(268,76,10),lamp(160,150,46,W,.1),lamp(224,146,26,W,.1),birds(12)],
 u_room:[lamp(131,118,36),moths(131,112,8),pulse(168,97,20,12,'130,200,255',.12,9),lamp(278,112,24,C,.08),clock(224,19,7)],
 u_laundry:[lamp(51,78,44,C,.16),moths(51,82,12),plane(16),birds(30),lamp(312,56,24)],
 u_exam:[clock(243,16,6),pulse(0,0,30,72,W,.06,16),shine(150,186,60,250)],
 u_lib:[lamp(190,100,44),moths(190,96,12),clock(140,13,6)],
 u_club:[lamp(135,48,60),lamp(185,48,60),moths(160,54,14),clock(98,12,6)],
 u_tutor:[lamp(136,44,70,W,.1),lamp(280,38,20,'200,210,255',.12),moths(104,24,10),clock(220,33,7)],
 u_guard:[pulse(14,11,130,80,C,.08,4),lamp(167,84,30),moths(167,86,8),clock(176,24,8),tube(93)],
 u_store:[lamp(141,22,56),moths(141,26,11),tube(95)],
 u_office:[lamp(185,86,40),moths(185,90,8),clock(241,11,8),pulse(113,90,34,24,'120,230,180',.1,7)],
 u_canteen:[lamp(16,52,34),lamp(164,53,34),lamp(229,52,34),lamp(281,40,22),moths(164,57,10),moths(281,42,8)],
 u_corr:[lamp(154,31,50),lamp(157,53,24),moths(154,34,10),tube(101)],
 // ซีซั่น 2 ตอนคืนรับน้อง: ค่าย ฝาย โรงสูบ ด่าน ห้องเชียร์ โรงรถน้ำ คลินิก (ฉากกลางแจ้งโคมเรืองเฉพาะกลางคืน)
 u_camp:[atNight(lamp(164,131,40,'255,130,50',.18)),atNight(lamp(143,68,26,W,.08)),atNight(lamp(252,61,30,W,.08)),flies(10,100,300,60,12),birds(14)],
 u_weir:[ripple(114,138,5,118,156),ripple(130,188,7,8,130),flies(0,110,150,60,7),birds(20)],
 u_pump:[lamp(203,58,34),moths(203,58,9),drip(36,30,150,21)],
 u_gate:[atNight(lamp(21,101,30)),atNight(moths(21,100,8)),birds(24)],
 u_cheer:[lamp(74,12,44,C,.09),lamp(237,12,44,C,.09),tube(57),clock(99,57,6)],
 u_yard:[atNight(lamp(133,70,40)),atNight(moths(133,70,12)),atNight(lamp(278,35,28)),atNight(moths(278,36,9)),birds(10)],
 u_clinic:[pulse(268,52,24,17,'120,255,180',.1,5),led(288,73,'90,220,120',30,1),sweep(88,22,50,40,230,40),lamp(248,55,30,C,.08)],
 u_anat:[tube(31),pulse(100,0,120,40,'214,236,255',.05,8),shine(150,186,110,210)],
 u_mgr:[atNight(lamp(130,92,46)),atNight(pulse(60,16,38,50,'120,150,240',.07,11)),shine(118,172,150,230)],
 u_gen:[lamp(141,30,36),led(162,88,'90,230,120',16,1),led(166,88,'240,190,70',38,1),shine(150,184,70,170)],
 u_cold:[tube(17),led(73,38,'90,240,160',30,1),led(78,38,'255,180,70',14,1),drip(148,97,108,9),pulse(130,30,56,32,'150,180,255',.05,12)],
 u_dock:[lamp(181,57,40),moths(181,58,10),pulse(100,80,56,46,'190,235,255',.06,10),shine(150,186,90,170),flash()],
 u_temple:[lamp(65,49,26),lamp(249,49,26),flame(152,124),birds(20)],
 u_regis:[atNight(lamp(263,101,30)),pulse(231,94,30,18,'140,210,240',.1,7),shine(116,126,20,300)],
 u_care:[atNight(lamp(256,61,34)),birds(14),flies(10,110,300,60,8)],
 // หอสมุดกลางคืน (s14)
 u_hall:[lamp(291,102,26),pulse(24,86,26,28,'190,255,225',.10,8),led(130,122,'255,190,80',34,1),led(185,122,'255,190,80',34,1),tube(41),shine(140,176,80,250)],
 u_slot:[lamp(152,31,26,'255,170,70'),led(146,69,'255,190,80',22,1),pulse(78,56,46,24,'140,170,255',.07,11),tube(43),shine(140,170,60,280)],
 u_read:[lamp(23,109,22),lamp(92,109,22),lamp(161,109,22),lamp(208,78,34),pulse(62,110,20,12,'200,220,255',.10,9),win([[33,84,5,6],[122,85,14,5],[189,65,6,8]]),shine(150,186,60,240)],
 u_stack:[tube(47),pulse(150,56,26,50,'140,175,255',.07,13),led(29,65,'160,255,200',50,1),shine(140,170,140,186)],
 u_spiral:[lamp(172,25,34),lamp(246,111,14),pulse(48,34,36,60,'130,160,255',.05,14),shine(150,186,150,280)],
 u_ctrl:[pulse(116,54,96,54,'210,240,230',.08,3),led(108,125,'255,120,90',18,1),led(150,125,'140,255,170',26,1),led(196,125,'255,200,90',30,1),film(118,56,28,16),tube(53)],
 u_rare:[lamp(215,44,24,'255,170,70'),led(212,93,'120,255,170',26,1),pulse(64,44,140,82,'255,220,150',.06,12),shine(150,180,70,220)],
 u_nook:[lamp(151,111,34),pulse(136,16,42,44,'130,160,255',.06,14),shine(140,180,120,200)],
 // เพจรู้ก่อน (s15)
 u_409:[lamp(146,92,24),lamp(97,64,22),lamp(222,64,22),pulse(150,92,20,14,'220,232,255',.14,8),shine(160,186,110,210)],
 u_stop:[lamp(231,77,26),lamp(162,77,22),lamp(58,36,30),moths(58,37,9),moths(231,79,9),pulse(66,72,40,66,'205,222,255',.10,9),lamp(250,143,12),lamp(295,142,12),flies(110,70,150,50,8),birds(16)],
 u_depot:[lamp(181,4,30),lamp(288,8,28),led(61,128,'140,255,190',24,1),led(228,55,'255,170,50',12,2),led(100,129,'240,245,255',60,1),drip(231,92,150,17),pulse(104,60,120,42,'255,215,150',.06,13),shine(170,190,60,260)],
 u_track:[lamp(80,70,22),lamp(142,78,16),moths(80,71,8),flies(10,90,300,70,10),led(208,83,'255,70,50',22,2),pulse(196,142,10,7,'210,230,255',.2,6),birds(18)],
 u_fire:[lamp(227,24,28),lamp(98,64,16,'110,255,180'),tube(59),pulse(118,30,46,42,'140,170,255',.05,12),shine(160,186,40,260)],
 u_copy:[lamp(44,40,26),lamp(107,40,26),pulse(78,102,38,6,'225,245,255',.34,5),pulse(141,102,38,6,'225,245,255',.34,7),pulse(206,86,24,16,'210,228,255',.10,9),tube(61),shine(170,188,100,280)],
 u_radio:[pulse(142,30,36,12,'255,90,70',.26,9),lamp(160,38,30,'255,90,70'),pulse(162,98,38,14,'150,255,180',.10,2),pulse(118,98,34,14,'255,226,160',.10,4),lamp(160,52,18),led(233,106,'255,80,60',16,1)],
 // วันรับปริญญา (s16)
 u_conv:[tube(67),shine(150,188,60,260),pulse(98,82,50,60,'255,240,205',.05,14)],
 u_cerem:[pulse(126,46,48,48,'255,214,120',.07,12),pulse(168,84,42,40,'255,240,210',.06,10),shine(116,126,70,260)],
 u_under:[lamp(83,74,26),led(177,170,'255,90,60',26,2),led(254,93,'120,255,170',22,1),tube(71),pulse(196,64,44,62,'255,190,110',.06,12),shine(150,186,110,300)],
 u_fund:[lamp(117,96,26),lamp(211,96,26),lamp(254,96,26),moths(117,97,8),moths(211,97,8),lamp(122,178,12),lamp(241,181,12),flies(10,110,300,70,9),birds(12)],
 u_burn:[pulse(0,0,320,192,'255,120,40',.09,3),lamp(225,95,110,'255,150,60',.2),lamp(85,120,70,'255,140,60',.1),shine(150,188,60,300)],
 u_gown:[lamp(99,40,30),lamp(213,42,30),pulse(252,60,46,92,'255,232,190',.08,10),led(163,119,'255,244,200',5,1),shine(160,186,60,260)],
 u_lawn:[lamp(92,62,14),lamp(228,63,14),pulse(70,64,100,84,'255,214,130',.05,13),led(191,64,'255,80,60',14,2),led(203,64,'110,255,150',14,2),flies(10,90,300,80,9),birds(14)],
 u_501:[lamp(141,97,28),lamp(73,45,30),pulse(182,102,22,14,'205,222,255',.12,9),shine(160,186,60,240)]
};
// ---------- บรรยากาศของฉากละเอียด (ภาพกว้าง 640) พิกัดเป็นพิกเซลจริงของภาพ 640x384 ----------
// ลำแสง หมอก ฝุ่นลอยในแสง ใบไม้ ดาว เงาเมฆ ไอร้อน เงาสะท้อนพื้นเปียก · ไม่ใส่ฝนเพราะเรื่องไม่ได้พูดถึงฝน
const mk=(w,h,f)=>{let c;return()=>{if(!c){c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h)}return c}};
const dot=mk(32,32,q=>{const G=q.createRadialGradient(16,16,0,16,16,16);G.addColorStop(0,'rgba(255,240,205,1)');G.addColorStop(.3,'rgba(255,232,185,.55)');G.addColorStop(1,'rgba(255,225,170,0)');q.fillStyle=G;q.fillRect(0,0,32,32)});
const puff=c=>mk(512,96,(q,w,h)=>{for(let i=0;i<46;i++){const x=hash(i,3)/1000*w,y=h*.5+(hash(i,7)/1000-.5)*h*.42,r=20+hash(i,11)/1000*26;for(const o of [-w,0,w]){const G=q.createRadialGradient(x+o,y,0,x+o,y,r);G.addColorStop(0,`rgba(${c},.16)`);G.addColorStop(1,`rgba(${c},0)`);q.fillStyle=G;q.fillRect(x+o-r,y-r,r*2,r*2)}}});
const wisp=mk(64,64,q=>{const G=q.createRadialGradient(32,32,0,32,32,32);G.addColorStop(0,'rgba(255,240,220,.42)');G.addColorStop(.5,'rgba(255,236,214,.16)');G.addColorStop(1,'rgba(255,236,214,0)');q.fillStyle=G;q.fillRect(0,0,64,64)});
const FOG={n:puff('150,170,225'),d:puff('255,244,220'),w:puff('255,222,175')};
const lit=f=>{const o=g.globalCompositeOperation;g.globalCompositeOperation='lighter';f();g.globalCompositeOperation=o;g.globalAlpha=1};
// แผ่นแสงสี่เหลี่ยมคางหมู ซ้อนเก้าชั้นให้ขอบนุ่ม
const shaft=(x0,x1,y0,x2,x3,y1,a,c)=>{const m0=(x0+x1)/2,m1=(x2+x3)/2,G=g.createLinearGradient(m0,y0,m1,y1);G.addColorStop(0,`rgba(${c},${(a*.17).toFixed(4)})`);G.addColorStop(.55,`rgba(${c},${(a*.075).toFixed(4)})`);G.addColorStop(1,`rgba(${c},0)`);g.fillStyle=G;for(let i=0;i<9;i++){const k=1.12-i*.12,k0=.55+.45*k;g.beginPath();g.moveTo(m0+(x0-m0)*k0,y0);g.lineTo(m0+(x1-m0)*k0,y0);g.lineTo(m1+(x3-m1)*k,y1);g.lineTo(m1+(x2-m1)*k,y1);g.fill()}};
const cone=(x,y,w,y1,a,c,w0)=>()=>{if(!night&&SUN[id])return;const s=Math.sin(t/19+x)*w*.03;lit(()=>shaft(x-(w0||5),x+(w0||5),y,x-w+s,x+w+s,y1,(a||.3)*(night?1:.6)*(1+.1*Math.sin(t/9+x)),c||W))};
// แสงจากหน้าต่างพาดห้อง: กลางคืนเป็นแสงจันทร์ กลางวันเป็นแดด
const beam=(x0,x1,y0,x2,x3,y1,a,only)=>()=>{if(only==='n'&&!night||only==='d'&&night)return;lit(()=>shaft(x0,x1,y0,x2,x3,y1,a*(night?.75:.6)*(1+.16*Math.sin(t/38+x0)),night?'130,165,255':'255,220,150'))};
const motes=(x,y,w,h,n,a)=>()=>lit(()=>{for(let i=0;i<n;i++){const sp=.12+hash(i,x)/1000*.22,px=x+((hash(i,5)/1000*w+t*sp+Math.sin(t/23+i)*7)%w+w)%w,py=y+((hash(i,9)/1000*h-t*sp*.5+Math.sin(t/31+i*2)*9)%h+h)%h,e=Math.min(1,(px-x)/24,(x+w-px)/24,(py-y)/24,(y+h-py)/24),r=2+hash(i,13)/1000*(i%6?3:7);g.globalAlpha=Math.max(0,e*(a||.5)*(.35+.65*Math.abs(Math.sin(t/17+i*1.7)))*(i%6?1:.4));g.drawImage(dot(),px-r,py-r,r*2,r*2)}});
const mist=(y,h,a,sp,wh)=>()=>{const T=FOG[wh||(night?'n':'d')]();for(let i=0;i<2;i++){const o=((t*(sp||.3)*(i?-.6:1)+i*210)%640+640)%640;g.globalAlpha=a*(i?.7:1)*(night?1:.5)*(1+.2*Math.sin(t/41+i*2));g.drawImage(T,o-640,y+i*h*.18,640,h);g.drawImage(T,o,y+i*h*.18,640,h)}g.globalAlpha=1};
const LF=['#8a9a4a','#b8863a','#6f8440','#c4a04a'];
const leaves=(n,y1,x0)=>()=>{for(let i=0;i<n;i++){const p=260+i*47,q=((t+i*83)%p)/p,k=(t+i*83)/p|0,x=(x0||0)+(hash(i,k)/1000*760-60)+q*120+Math.sin(q*17+i)*20,y=-10+q*(y1+10),r=q*22+i,w=5*Math.abs(Math.cos(r))+1.2;g.save();g.globalAlpha=(night?.55:.9)*Math.min(1,(1-q)*8);g.translate(x,y);g.rotate(Math.sin(r*.6));g.fillStyle=LF[(i+k)%4];g.beginPath();g.ellipse(0,0,w,2.4,0,0,7);g.fill();g.restore()}};
const stars=B=>()=>{if(!night)return;lit(()=>B.forEach((b,j)=>{for(let i=0;i<b[4];i++){const x=b[0]+hash(i+j*31,2)/1000*b[2],y=b[1]+hash(i+j*31,6)/1000*b[3],e=Math.max(0,Math.sin(t/(11+i%5*4)+i*2.3)),r=1.2+e*3.2;g.globalAlpha=.25+.65*e*e;g.drawImage(dot(),x-r,y-r,r*2,r*2)}}))};
const shoot=(x,y,p)=>()=>{if(!night)return;const q=(t%p)/13;if(q>1)return;const k=t/p|0,x0=x+hash(k,4)/1000*180,y0=y+hash(k,8)/1000*30,X=x0+q*150,Y=y0+q*44,G=g.createLinearGradient(X,Y,X-60,Y-18),a=Math.sin(q*PI);G.addColorStop(0,`rgba(255,255,240,${a.toFixed(2)})`);G.addColorStop(1,'rgba(255,255,240,0)');g.strokeStyle=G;g.lineWidth=1.6;g.beginPath();g.moveTo(X,Y);g.lineTo(X-60,Y-18);g.stroke()};
// เงาสะท้อนบนพื้นเปียกหรือพื้นขัดเงา: เลื่อนแถวของภาพเองทีละนิด
const mirror=(x,y,w,h,a)=>()=>{if(!night)return;for(let i=0;i<h;i+=2){const o=Math.sin(i*.42+t*.2)*a*(.3+.7*i/h);if(Math.abs(o)>.25)g.drawImage(im,x,y+i,w,2,x+o,y+i,w,2)}};
const vap=(x,y,h,n,a)=>()=>lit(()=>{const T=wisp();for(let i=0;i<n;i++){const q=((t+i*60/n)%60)/60,r=8+q*22;g.globalAlpha=(a||.5)*Math.sin(q*PI)*(night?1:.7);g.drawImage(T,x-r+Math.sin(t/13+i*2)*(2+q*9),y-q*h-r,r*2,r*2)}});
// เงาเมฆลอยผ่านตอนกลางวัน
const cloud=()=>()=>{if(night)return;const x=(t*1.1)%1100-300,G=g.createRadialGradient(x,190,20,x,190,250);G.addColorStop(0,'rgba(30,45,70,.2)');G.addColorStop(1,'rgba(30,45,70,0)');g.fillStyle=G;g.fillRect(x-250,0,500,384)};
// แสงไฟรถข้างนอกกวาดผ่านผนังเป็นริ้วมู่ลี่
const blinds=(p,x0,x1,y,h)=>()=>{if(!night)return;const q=(t%p)/46;if(q>1)return;const x=x0+(x1-x0)*q,a=.13*Math.sin(q*PI);lit(()=>{for(let i=0;i<7;i++){g.fillStyle=`rgba(255,232,185,${a.toFixed(3)})`;g.beginPath();g.moveTo(x,y+i*h/7);g.lineTo(x+110,y+i*h/7-10);g.lineTo(x+110,y+i*h/7-3);g.lineTo(x,y+i*h/7+8);g.fill()}})};
const edge=mk(160,96,(q,w,h)=>{const G=q.createRadialGradient(80,46,46,80,48,104);G.addColorStop(0,'rgba(4,6,16,0)');G.addColorStop(1,'rgba(4,6,16,.62)');q.fillStyle=G;q.fillRect(0,0,w,h)});
const vig=a=>()=>{g.globalAlpha=(night?a:a*.45)*(1+.07*Math.sin(t/27));g.imageSmoothingEnabled=true;g.drawImage(edge(),0,0,640,384);g.globalAlpha=1};
const AT={
 // แฟ้มลับ
 h_desk:[beam(80,165,50,150,330,384,.12,'n'),beam(480,560,50,560,700,384,.09,'n'),cone(272,165,60,215,.2,C,14),cone(376,165,60,215,.2,C,14),motes(150,90,340,250,22,.5),vig(.6)],
 h_doc:[cone(133,148,110,340,.24,C,16),motes(40,110,300,220,20,.55),blinds(520,300,640,60,190),mist(300,74,.24,.1),vig(.75)],
 h_linen:[cone(320,46,170,340,.2,W,34),motes(170,60,300,260,24,.55),mist(290,80,.22,.1),vig(.6)],
 h_lobby:[cone(320,46,140,250,.14,C,40),motes(200,110,250,130,12,.4),mist(270,100,.42,.18),blinds(640,20,420,50,170),vig(.7)],
 h_med:[cone(320,44,190,330,.2,W,30),motes(150,60,340,260,16,.4),mist(300,76,.34,.14),vig(.6)],
 h_park:[cone(320,82,200,310,.16,W,60),mist(250,110,.6,.26),mist(300,80,.34,-.16),motes(120,90,400,190,14,.35),vig(.5)],
 h_room7:[beam(250,440,100,120,420,384,.13,'n'),stars([[256,104,46,40,4],[308,100,76,30,4],[396,100,40,40,3]]),motes(150,120,340,220,18,.5),mist(306,70,.24,.1),vig(.65)],
 h_stair:[cone(320,86,210,380,.2,'205,255,215',16),motes(170,90,300,250,22,.45),mist(290,92,.5,.2),vig(.7)],
 h_ward:[cone(322,52,150,360,.17,'225,255,235',66),cone(322,108,80,300,.12,'225,255,235',40),motes(180,60,290,270,20,.45),mist(290,90,.3,.12),vig(.6)],
 // ซีซั่นแรก: ภาพพิกเซล 320 ใช้พิกัด 640 เหมือนกัน (ไม่ใช้ mirror เพราะตัดภาพต้นฉบับตามพิกัด 640)
 archive:[cone(320,48,190,345,.16,C,34),motes(150,60,340,280,26,.6),mist(300,84,.22,.1),vig(.6)],
 band:[cone(215,78,70,250,.22,'255,150,140'),cone(318,78,80,260,.2,'255,170,150'),cone(422,78,70,250,.22,'255,150,140'),motes(150,70,340,240,18,.45),mist(260,70,.18,.16,'w')],
 blackout:[stars([[0,20,120,90,8],[440,20,190,110,10]]),shoot(430,20,900),mist(300,80,.5,.25),mist(20,80,.22,.12)],
 board:[motes(80,60,480,260,18,.4),beam(90,230,60,40,260,384,.09,'n'),mist(310,70,.14,.1),vig(.6)],
 booth:[cone(112,48,90,360,.3,C),mist(290,90,.45,.22),stars([[220,10,400,100,14]]),shoot(300,10,880),leaves(3,360)],
 carpark:[cone(424,140,80,300,.2,C,20),cone(20,140,60,290,.14,C,16),mist(240,70,.4,.2),motes(100,120,440,180,14,.35)],
 cell:[cone(322,40,130,330,.16,C,20),motes(180,60,300,260,20,.45),mist(290,70,.3,.1),vig(.7)],
 cinema:[beam(250,390,60,40,600,384,.1),motes(120,40,400,220,30,.6),mist(260,90,.24,.12),vig(.8)],
 clinic:[cone(253,88,150,350,.18,C,20),motes(140,90,360,240,16,.4),vig(.5)],
 coop:[beam(60,200,90,150,400,372,.14),cone(438,68,150,300,.14,W,90),motes(80,80,480,260,22,.5),vig(.45)],
 copy:[cone(322,90,170,330,.18,C,90),motes(150,90,340,220,18,.4),mist(300,76,.2,.12),vig(.7)],
 corr:[cone(320,18,110,330,.18,W,40),motes(230,30,180,280,18,.45),mist(300,70,.24,.1)],
 court:[beam(240,400,10,180,460,300,.13),cone(58,138,50,250,.14),cone(582,138,50,250,.14),motes(140,40,360,260,26,.55),vig(.7)],
 ext:[mist(280,90,.5,.25),cloud(),leaves(5,350),cone(314,258,70,350,.18)],
 ext06:[cloud(),leaves(4,340),beam(-40,80,-10,160,440,384,.16,'d'),mist(300,70,.2,.2,'d')],
 faculty:[cone(322,72,190,330,.2,W,26),motes(120,80,400,240,20,.45),mist(300,76,.16,.1),vig(.6)],
 firm:[cone(322,34,170,320,.14,W,90),cone(218,226,60,330,.14),cone(422,226,60,330,.14),motes(160,50,320,280,24,.5),vig(.6)],
 flood:[mist(290,90,.6,.3),mist(20,90,.3,.2),cone(354,206,60,300,.2),cone(354,280,60,370,.18)],
 gen:[mist(200,160,.4,.35),vap(330,170,60,3,.18)],
 gold:[cone(318,66,180,330,.16,'255,190,120',20),motes(140,60,360,260,22,.55),vig(.5)],
 hall:[beam(230,410,90,190,450,384,.12),cone(320,30,150,250,.12,C,20),motes(140,50,360,260,24,.5),mist(300,80,.16,.1),vig(.8)],
 kitchen:[cone(260,72,150,340,.2,W,20),vap(252,150,70,5,.3),vap(344,158,60,3,.22),vap(384,158,60,3,.22),motes(120,60,380,240,16,.4)],
 landoff:[cone(90,60,90,250,.1,C,46),cone(322,60,90,250,.1,C,46),cone(560,60,90,250,.1,C,46),motes(60,80,520,220,18,.35)],
 laundry:[cone(322,48,240,350,.16,W,150),vap(300,150,70,4,.2),motes(80,70,460,240,18,.4)],
 ledge:[mist(120,90,.45,.2),mist(300,84,.35,.3),cloud()],
 lobby:[cone(296,82,130,290,.22,W,18),motes(140,80,340,180,18,.45),mist(250,80,.4,.16),vig(.7)],
 lot:[stars([[0,0,640,70,18]]),shoot(200,6,860),mist(280,90,.4,.22),cone(312,150,50,260,.18),cone(432,150,50,260,.18),cloud()],
 mailrow:[cone(320,78,190,350,.2,C,76),motes(120,80,400,250,18,.4),mist(300,80,.24,.1),vig(.7)],
 market:[mist(150,90,.35,.25,'w'),vap(70,220,110,6,.32),vap(100,215,100,5,.28),vap(520,220,110,6,.32),motes(180,60,280,260,22,.5),mist(310,70,.25,.2,'w')],
 nuanh:[stars([[80,6,100,80,8],[470,6,150,50,8]]),shoot(460,6,820),mist(270,90,.42,.2),cone(336,208,60,320,.22),leaves(4,340)],
 oatoff:[cone(390,130,130,330,.22,W,14),stars([[110,200,200,120,8]]),motes(260,110,260,220,20,.5),blinds(380,90,560,60,250),vig(.55)],
 office:[cone(318,70,190,340,.18,W,20),motes(140,70,360,250,22,.5),beam(0,56,60,60,250,384,.12),vig(.5)],
 oldoff:[beam(220,400,40,60,430,384,.24),motes(180,40,320,310,34,.75),vig(.45)],
 park:[mist(270,100,.55,.22),cloud(),leaves(5,350),beam(-40,80,-10,160,440,384,.16,'d')],
 post:[cone(462,118,110,350,.26,W,20),motes(340,110,240,230,20,.5),mist(310,70,.18,.1),vig(.7)],
 r104:[cone(320,84,170,340,.2,W,12),motes(140,60,360,270,24,.55),mist(310,70,.14,.1),vig(.6)],
 r204:[cone(322,76,150,250,.2,W,16),cone(274,160,60,240,.2),motes(140,70,360,250,20,.5),vig(.6)],
 r303:[beam(220,400,30,130,430,384,.24),motes(150,40,340,310,30,.7),blinds(420,60,520,60,240),vig(.45)],
 r404:[beam(430,520,60,60,360,384,.2),motes(80,60,440,290,28,.55),mist(280,100,.34,.14),vig(.85)],
 roof:[stars([[70,20,380,120,20]]),shoot(140,14,780),mist(170,80,.35,.2),mist(300,84,.28,.26),cloud()],
 rooftarp:[mist(60,160,.45,.3),mist(260,110,.4,.35),cone(150,190,80,300,.2,W,24)],
 shelter:[cone(86,138,70,300,.2,W,8),beam(350,470,90,270,560,384,.14),motes(80,80,460,260,18,.4),mist(300,76,.3,.14)],
 shop:[cone(250,120,180,350,.14,W,100),mist(290,90,.32,.2),motes(170,120,300,220,16,.45)],
 stair:[cone(626,160,100,384,.24),mist(280,100,.5,.24),stars([[0,0,90,120,6]]),leaves(3,360)],
 stairw:[beam(330,500,-10,200,400,300,.26),motes(280,20,230,280,30,.65),mist(270,100,.5,.2)],
 station:[cone(192,54,110,340,.16,C,48),cone(428,54,110,340,.16,C,48),motes(120,60,400,250,18,.35),vig(.45)],
 store:[cone(370,42,150,270,.2,W,8),motes(180,40,360,220,20,.45),mist(230,90,.4,.18),vig(.7)],
 study:[beam(560,640,60,250,470,384,.18),motes(180,40,400,300,26,.55),cone(142,180,60,270,.18),vig(.5)],
 tank:[mist(40,130,.4,.25),mist(230,140,.35,.3),cloud()],
 under:[mist(230,110,.5,.3),stars([[260,20,240,70,8]]),cone(484,104,70,300,.24,C),cone(330,168,50,290,.16,C)],
 util:[cone(192,82,130,330,.2,W,8),motes(100,80,380,250,18,.4),mist(290,90,.35,.14),vap(210,250,60,3,.16),vig(.7)],
 visit:[cone(60,40,90,240,.12,C,36),cone(320,40,90,240,.12,C,30),cone(600,40,90,240,.12,C,36),motes(60,60,520,220,18,.3),vig(.55)],
 wat:[cone(216,270,90,384,.12,'255,170,90',30),motes(140,60,360,290,24,.6),mist(290,90,.42,.18),stars([[180,0,440,40,14]]),vap(216,250,90,3,.14)],
 // ซีซั่นสอง
 u_dorm:[stars([[0,0,92,110,9],[550,0,90,120,8]]),shoot(560,4,900),beam(-60,60,-10,120,420,384,.2,'d'),cloud(),cone(536,136,74,344,.42),mirror(0,357,640,27,3),mist(286,96,.75,.35),leaves(7,350),vig(.7)],
 u_room:[beam(262,410,60,230,520,384,.3),cone(262,248,58,330,.3),motes(210,60,270,250,20),mist(300,90,.3,.2),vig(.7)],
 u_laundry:[stars([[0,0,640,100,18]]),shoot(120,6,760),beam(420,560,-10,120,420,384,.2,'d'),cloud(),mist(250,130,.8,.45),leaves(4,370),vig(.7)],
 u_exam:[beam(0,70,10,220,560,384,.42),beam(-60,20,10,40,330,384,.3),motes(60,60,500,250,26,.6),vig(.75)],
 u_lib:[cone(376,226,78,300,.34,W,26),cone(72,30,92,300,.26,'190,215,255'),cone(546,30,84,250,.22),motes(280,120,250,170,22,.6),mist(290,100,.28,.15,'w'),vig(.85)],
 u_club:[cone(318,102,190,300,.34,W,88),beam(38,96,46,60,260,384,.22),motes(150,100,340,170,24,.55),vig(.75)],
 u_tutor:[beam(536,590,60,300,470,384,.26),cone(272,60,170,300,.16,W,90),motes(120,60,400,240,22,.5),mist(310,80,.24,.18,'w'),vig(.7)],
 u_guard:[beam(20,290,30,60,430,384,.12,'n'),cone(334,176,62,240,.34),motes(200,110,260,170,16,.5),mist(300,90,.34,.2),vig(.8)],
 u_store:[cone(282,52,150,340,.32),beam(12,96,20,60,280,350,.2),motes(150,60,300,240,22,.5),mist(280,110,.5,.25),vig(.85)],
 u_office:[beam(6,160,30,130,430,384,.24),blinds(310,-60,600,60,120),cone(366,176,70,262,.36),motes(60,60,420,230,20,.5),vig(.75)],
 u_canteen:[cone(32,108,54,250,.26),cone(328,110,54,250,.26),cone(459,106,50,250,.24),cone(562,82,74,330,.26),beam(470,640,-10,420,640,384,.22,'d'),vap(72,168,100,6,.5),vap(152,178,84,6,.42),mist(290,96,.42,.3),leaves(3,360,420),vig(.7)],
 u_corr:[cone(308,66,130,330,.26),cone(314,106,60,250,.2),beam(296,352,160,270,372,384,.26),mirror(276,262,102,122,.9),motes(180,60,280,250,20,.45),mist(290,96,.42,.22),vig(.85)],
 u_camp:[stars([[0,0,640,70,16]]),shoot(150,8,800),mist(96,110,.55,.25),vap(328,252,62,4,.22),motes(30,160,580,160,16,.55),beam(-60,60,-10,120,420,384,.16,'d'),cloud(),leaves(5,350),vig(.65)],
 u_weir:[stars([[0,0,640,70,14]]),shoot(60,6,900),mist(128,90,.6,.2),mist(196,90,.3,.13),motes(30,210,260,140,9,.45),beam(-60,60,-10,120,420,384,.18,'d'),cloud(),leaves(6,360),vig(.7)],
 u_pump:[beam(112,234,60,250,430,350,.5),motes(130,70,300,250,24,.6),cone(406,120,120,320,.2),vig(.8)],
 u_gate:[mist(100,120,.5,.25),mist(214,90,.22,.14),atNight(cone(42,206,44,300,.22)),beam(520,660,-10,150,470,384,.16,'d'),cloud(),leaves(6,370),vig(.65)],
 u_cheer:[cone(147,20,130,270,.12,C,80),cone(475,20,130,270,.12,C,80),beam(90,420,70,150,540,340,.2,'d'),motes(130,80,380,230,18,.4),vig(.65)],
 u_yard:[atNight(cone(266,142,130,312,.24)),atNight(cone(556,76,80,300,.3)),mist(120,90,.22,.18),motes(170,140,230,150,14,.4),cloud(),leaves(4,360),vig(.7)],
 u_clinic:[cone(495,112,72,250,.13),beam(182,276,90,150,360,370,.18),motes(150,90,280,230,12,.35),vig(.75)],
 u_anat:[beam(250,390,120,520,60,300,.14),motes(140,60,360,240,18,.45),mist(300,70,.14,.1),vig(.75)],
 u_mgr:[beam(100,196,40,330,200,370,.16),motes(80,40,320,230,16,.4),atNight(cone(261,192,90,330,.16)),vig(.7)],
 u_gen:[cone(283,58,110,300,.18),beam(316,398,20,250,70,300,.14),motes(120,40,260,220,20,.5),mist(250,80,.16,.2),vig(.85)],
 u_cold:[beam(258,376,90,360,200,370,.13),motes(140,60,360,220,12,.3),mist(262,70,.24,.16),vig(.8)],
 u_dock:[cone(363,113,96,300,.24),mist(230,120,.2,.2),cloud(),vig(.8)],
 u_temple:[beam(180,470,60,560,120,340,.12),motes(120,90,400,220,24,.5),mist(170,70,.16,.12),leaves(5,360),vig(.65)],
 u_regis:[beam(424,536,90,470,250,372,.15),motes(200,60,360,240,18,.45),atNight(cone(526,202,60,270,.2)),vig(.7)],
 u_care:[atNight(mist(200,90,.16,.12)),beam(330,470,20,330,150,370,.12,'d'),cloud(),leaves(7,360),motes(60,120,480,180,14,.4),vig(.6)],
 u_hall:[cone(320,40,130,300,.16,W,60),beam(150,320,90,130,330,384,.10),mirror(0,300,640,80,.8),motes(120,60,400,240,20,.45),mist(300,80,.2,.14),vig(.9)],
 u_slot:[cone(305,70,120,320,.16,'255,190,110'),beam(150,246,110,190,420,384,.2),motes(120,60,380,240,16,.4),mist(300,80,.22,.18),vig(.85)],
 u_read:[beam(56,146,10,140,330,384,.18),beam(210,308,10,280,470,384,.14),cone(417,166,70,330,.3),motes(60,40,500,280,24,.55),mist(306,76,.2,.12),vig(.85)],
 u_stack:[cone(326,46,60,330,.26,'190,215,255'),mirror(290,250,90,120,1.1),motes(240,60,180,270,16,.5),mist(290,90,.3,.14),vig(.95)],
 u_spiral:[cone(345,56,150,330,.26),beam(95,165,50,170,360,384,.16),motes(150,60,380,260,22,.5),mist(300,84,.22,.14),vig(.85)],
 u_ctrl:[beam(230,430,100,150,520,330,.13),cone(214,205,40,250,.2),motes(200,80,300,200,16,.4),mist(306,76,.18,.14),vig(.9)],
 u_rare:[beam(130,410,80,120,440,384,.12),cone(431,92,90,300,.16,'255,180,90'),mirror(120,290,330,90,.9),motes(120,60,360,250,20,.45),mist(300,80,.24,.12),vig(.9)],
 u_nook:[beam(276,350,40,230,420,384,.16),cone(303,226,110,370,.18),motes(120,60,400,280,26,.6),mist(310,70,.16,.1),vig(.8)],
 u_409:[beam(278,362,70,220,470,384,.14),cone(292,190,46,260,.26),motes(150,60,360,270,22,.5),mist(310,70,.16,.1),vig(.75)],
 u_stop:[stars([[270,0,370,90,16]]),shoot(300,8,820),cone(463,158,84,300,.24),cone(325,158,72,300,.16),cone(117,76,70,300,.24),mist(170,90,.4,.2),mirror(0,350,640,34,2),beam(-60,60,-10,120,420,384,.18,'d'),cloud(),leaves(5,340),vig(.7)],
 u_depot:[cone(363,10,170,330,.2,W,24),cone(576,16,110,330,.16),beam(120,470,70,60,420,384,.09),mirror(150,344,420,40,1.6),motes(120,40,420,280,22,.45),mist(300,90,.28,.18),vig(.85)],
 u_track:[stars([[180,0,300,90,14]]),shoot(220,6,900),cone(161,146,64,320,.26),cone(284,160,36,260,.18),mist(196,90,.6,.22),beam(-60,60,-10,120,420,384,.2,'d'),cloud(),leaves(8,350),vig(.8)],
 u_fire:[cone(455,58,110,330,.18),beam(236,328,60,120,330,384,.16),motes(120,60,380,270,18,.45),mist(310,70,.18,.12),vig(.75)],
 u_copy:[cone(89,84,70,250,.24),cone(215,84,70,250,.24),motes(60,60,480,260,18,.4),vap(330,208,40,3,.12),vig(.7)],
 u_radio:[cone(72,20,90,250,.18),cone(560,20,90,250,.18),cone(320,24,150,260,.14),motes(120,60,400,220,20,.45),mist(300,80,.16,.1),vig(.85)],
 u_conv:[beam(250,268,-10,176,320,310,.42),motes(150,20,260,300,34,.7),mist(120,120,.2,.12,'w'),mirror(0,320,640,60,.7),vig(.8)],
 u_cerem:[beam(300,318,-10,310,450,330,.34),beam(60,90,0,130,300,320,.12),beam(520,548,0,330,500,320,.12),motes(120,20,400,300,34,.65),mist(230,110,.2,.12,'w'),vig(.75)],
 u_under:[beam(262,372,-10,236,408,330,.34),beam(386,470,130,250,560,384,.16),cone(167,150,70,330,.2),motes(200,10,240,310,30,.7),mist(300,84,.34,.18),vig(.85)],
 u_fund:[stars([[330,0,300,80,14]]),shoot(380,6,860),cone(235,196,70,330,.24),cone(423,196,70,330,.24),cone(509,196,64,330,.2),mist(250,90,.36,.18),beam(-60,60,-10,120,420,384,.2,'d'),cloud(),vig(.7)],
 u_burn:[mist(60,170,.5,.5),mist(200,120,.4,.35,'w'),motes(200,0,420,340,30,.6),vig(.9)],
 u_gown:[cone(198,86,110,330,.2),cone(426,88,110,330,.2),beam(420,520,70,330,470,384,.14),motes(80,60,480,270,22,.5),vap(520,262,60,4,.26),vig(.75)],
 u_lawn:[stars([[330,0,300,70,14]]),shoot(360,6,840),cone(552,165,120,330,.16),mist(210,90,.36,.2),beam(-60,60,-10,120,420,384,.2,'d'),cloud(),leaves(3,340),vig(.7)],
 u_501:[beam(270,384,50,230,500,384,.16),cone(292,192,80,270,.26),motes(120,50,400,280,24,.55),mist(310,70,.16,.1),vig(.8)]
};
function scene(ctx,k,img,tt,n){if(!F[k])return;g=ctx;im=img;t=tt;night=n;id=k;g.save();g.scale(.5,.5);g.lineWidth=1;for(const f of F[k])f();g.restore();if(img&&img.naturalWidth&&AT[k]){g.save();g.scale(.25,.25);g.imageSmoothingEnabled=true;for(const f of AT[k])f();g.restore()}last=t}
// ตำแหน่งเปลือกตาบนรูป 96x96: [กว้าง, สูง, x, y, สี, x, y, สี] คนที่ใส่แว่นดำหรือมองไม่เห็นตาไม่มีรายการ
const EY={amnat:[6,3,32,36,'763a35',47,36,'955643'],aoy:[6,5,43,28,'9f5650',57,31,'c95130'],bai:[9,5,34,39,'b08687',53,39,'be7489'],boon:[7,3,42,30,'d8a78d',56,30,'d8a78d'],buaphan:[6,3,42,33,'c49d81',57,33,'ceac92'],chat:[6,3,39,36,'75322c',54,35,'d39772'],chit:[7,3,38,32,'ae683c',53,32,'ca987a'],chom:[8,3,39,41,'cf9880',58,40,'cf9880'],duen:[7,3,38,30,'6e4f4a',56,30,'6e4f4a'],ek:[6,3,51,33,'bb8353',61,34,'2d4650'],fai:[8,5,36,36,'d18c7a',52,36,'d18c7a'],fon:[7,4,38,29,'9f7a76',54,29,'9f7a76'],hong:[8,4,39,31,'d59783',55,31,'d59783'],iw:[8,5,31,36,'b17f6f',48,36,'b77f74'],jam:[6,3,45,33,'a16249',61,33,'965b44'],jiw:[9,5,31,36,'624c56',48,36,'624c56'],jo:[7,3,41,34,'b06e50',57,36,'d0d3d9'],kaew:[6,4,52,35,'d7bba3',66,35,'cf9068'],kamon:[8,3,34,36,'d4b498',52,36,'d4b498'],ked:[8,4,43,34,'b98e7e',58,34,'b98e7e'],keng:[6,3,39,34,'8f4f4f',54,34,'ac9097'],kim:[6,3,37,33,'ba7559',50,33,'ad6b54'],korn:[8,3,34,40,'ac6e66',54,40,'ac6e66'],kru:[6,4,43,29,'c7a587',58,29,'c7a587'],lamduan:[6,4,39,26,'d8ac8a',50,25,'d79c93'],leng:[7,3,38,34,'c78456',54,34,'c78456'],lock:[5,3,46,24,'cfa274',57,25,'cfa274'],luangta:[6,3,35,30,'d58466',51,30,'d58466'],mai:[6,3,29,30,'7a3227',43,30,'944b38'],meen:[8,5,37,33,'6e6367',55,34,'6e6367'],mint:[8,6,32,34,'93625a',48,32,'8c625a'],mod:[8,5,26,35,'a57a7c',42,33,'a57a7c'],moo:[6,3,39,32,'d77a56',54,32,'cfb894'],mor:[7,5,47,29,'d0b2a3',58,31,'d0b2a3'],nat:[7,4,39,28,'ceae96',51,28,'ceae96'],non:[7,4,37,36,'8e615d',52,36,'8e615d'],noon:[6,6,35,27,'d7b8a0',48,27,'d5b0a0'],nop:[8,6,35,37,'8c5649',51,37,'8c5649'],nuan:[6,4,41,31,'7b3d34',54,31,'cf9177'],num:[6,4,43,40,'af8475',60,39,'af8475'],oat:[6,3,32,26,'d6a682',46,25,'d6bba0'],ochit:[6,3,41,33,'c0aba1',57,33,'c0aba1'],orn:[6,4,34,32,'5a4357',45,32,'855260'],pa:[8,4,36,37,'ac7464',55,37,'ac7464'],pakin:[6,4,30,35,'af7e6f',46,34,'c99f87'],perm:[7,3,33,33,'9c573c',49,33,'c08459'],phum:[9,8,35,38,'9b7d81',54,38,'9b7d81'],pim:[6,4,45,26,'ca9493',57,27,'ae7c6d'],por:[7,3,36,40,'c88987',54,40,'c88987'],prae:[7,4,36,36,'936a6b',53,36,'b96a91'],puk:[7,4,45,32,'d6bcab',58,33,'d2a893'],raem:[6,3,39,31,'cf8d65',53,31,'d0b2a1'],rider:[6,5,34,33,'933a4d',49,33,'d7c2a8'],sai:[9,5,30,40,'d79b76',47,40,'d7a576'],sak:[6,4,44,37,'b98268',63,37,'d39b7a'],sri:[7,4,40,30,'c68562',55,30,'c68562'],tee:[7,3,39,28,'d58f7a',55,28,'d58f7a'],thana:[7,3,36,37,'d6967c',52,37,'d6967c'],tida:[7,4,37,33,'c79b81',53,33,'cd8a71'],to:[6,3,45,29,'d7c1b0',59,29,'bf8781'],ton:[7,4,41,32,'886175',57,34,'886175'],wan:[7,4,36,31,'c5a7a5',53,31,'c5a7a5'],wira:[6,3,38,34,'d59377',53,33,'d59377'],wit:[6,3,33,33,'773338',47,33,'c28366'],ynuan:[7,4,38,39,'d6ae89',54,39,'d6ae89'],ysri:[7,3,36,31,'d38d5e',52,31,'d38d5e'],ywira:[7,3,37,29,'c3856a',50,29,'d2a991'],tai:[7,4,31,37,'c1796f',45,37,'d78b7b'],da:[8,4,37,34,'c2825e',52,34,'bc8a6b'],phop:[7,4,32,39,'b87e64',49,38,'b87e64'],piak:[6,3,40,33,'d07350',57,34,'d07350'],nid:[8,5,34,36,'de9b7c',51,36,'de9b7c'],chuen:[7,4,37,37,'ac725f',53,37,'c1856a']};
return{scene,eyes:w=>EY[w],ids:Object.keys(F),air:Object.keys(AT)};
})();
