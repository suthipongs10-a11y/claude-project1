# ห้องธุรการของเจ๊พร: โต๊ะเหล็กเก่า เครื่องคิดเลขมีม้วนกระดาษไหล กล่องเงิน ซองเรียงแถว ตู้เอกสาร พัดลมเพดานหมุน ตารางรื้อฉากบนผนัง
from u_s34lib import *
CAM=(.10,-2.45,1.78);LOOK=(.0,1.3,1.02)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=27,sky=('#0a1218','#1a2632',.4) if not day else ('#a8c8dc','#f0ead8',1.0),exposure=1.15 if not day else .75,seed=1006);hroom(-2.7,2.7,2.5,2.8,-4,holes=[(1.35,1.15,2.35,2.25)],seed=21,floor=('#8a8676','#6a6456','#837f70'));frame(1.85,2.55,1.15,1.0,1.1,mat('#5a6a62','wood',var=.3),.05,2,2,.1);gm=mat('#5a7068','metal',rough=.5,var=.25);wd=mat('#6a4a30','wood',rough=.3,var=.3);dk=mat('#1a1c1f','gloss',rough=.35);r=random.Random(3)
    # โต๊ะ
    box(-.1,.95,.74,2.3,.95,.05,wd,.014);[box(-.1+q*.92,.95,0,.44,.86,.74,gm,.012) for q in(-1,1)];[(box(-.1+q*.92,.515,.08+j*.225,.38,.012,.20,mat('#64807a','metal',rough=.5,var=.2),.006),box(-.1+q*.92,.50,.17+j*.225,.12,.02,.02,mat('#b8bec0','metal'),.004)) for q in(-1,1) for j in range(3)]
    # เครื่องคิดเลขกับม้วนกระดาษ
    k=grp();box(0,0,0,.26,.30,.06,mat('#d8d2c0','gloss',rough=.5),.015,rot=(6,0,0));box(0,.10,.075,.18,.05,.02,mat('#1a3a2a','emit',emit=.4),.003);[box(-.085+(i%4)*.055,.03-(i//4)*.05,.070-(i//4)*.005,.040,.034,.014,mat(('#4a4e52','#8a8e92','#c86a2a')[(i%4==3)*2 or i%2],'gloss'),.004) for i in range(16)];cyl(0,.19,.10,.035,.18,mat('#f4efe0','fabric',var=.03),rot=(0,90,0),seg=20);endgrp(k,(-.20,.85,.79),10)
    vs=[];n=26
    for i in range(n+1):t=i/n;y=1.08-.05*math.sin(t*3)+.45*t*0-.0;xx=-.24-.62*t;zz=.90*(1-t)**2+.80*(1-(1-t)**2)+.05*abs(math.sin(t*7+0*a2))*(1-t*.4);vs+=[(xx,1.04+.03*math.sin(t*6+a2)*t,zz),(xx,1.11+.03*math.sin(t*6+a2)*t,zz)]
    mesh(vs,[(i*2,i*2+2,i*2+3,i*2+1) for i in range(n)],mat('#f6f1e2','fabric',var=.03),True)
    # กล่องเงิน ซองค่าตัวเรียงสิบสองซอง แบงก์ปึก
    k=grp();box(0,0,0,.42,.30,.10,mat('#8a2a2a','metal',rough=.35,var=.2),.01);box(0,.17,.10,.42,.02,.26,mat('#8a2a2a','metal',rough=.35,var=.2),.008,rot=(-12,0,0));[box(-.13+i*.085,0,.09,.075,.24,.025,mat(('#6a9a7a','#a86a8a','#5a7aa8','#c8a05a')[i],'fabric',var=.15),.004) for i in range(4)];endgrp(k,(.72,1.05,.79),-14)
    [box(-.95+(i%6)*.165,.72+(i//6)*.16+.0,.79+.004*(i%2),.14,.12,.006,mat('#c8a468','fabric',var=.08),.002,rot=(0,0,r.uniform(-5,5))) for i in range(12)]
    for i in range(3):box(.28,.66+i*.02,.79+i*.012,.30,.21,.011,mat(('#f0e8d2','#e8dcc0','#f4eedc')[i],'fabric',var=.05),.002,rot=(0,0,6-i*5))
    [box(.28,.60+i*.026,.827,.22-.03*(i%3),.004,.001,mat('#4a5a7a','wall',var=0),0,rot=(0,0,-4)) for i in range(6)];cyl(.95,.66,.79,.05,.11,dk,seg=20);[tube([(.95,.66,.85),(.95+.05*math.cos(i*1.3),.66+.05*math.sin(i*1.3),1.03)],.006,mat(('#c83a2a','#2a4a8a','#3a7a4a','#e8b03a')[i%4],'gloss')) for i in range(5)]
    hanging(-.1,.9,2.8,.92,40,'#ffd8a0',.05*math.sin(a2),'#2f5a4a',.05,14)
    # ตู้เอกสาร ตารางบนผนัง ชั้นแฟ้ม พัดลมเพดาน
    for i in range(3):x=-2.2+i*.56;box(x,2.2,0,.52,.52,1.36,gm,.014);[(box(x,1.93,.06+j*.33,.46,.014,.30,mat('#64807a','metal',rough=.5,var=.2),.006),box(x,1.915,.20+j*.33,.14,.02,.025,mat('#b8bec0','metal'),.004)) for j in range(4)]
    pile(-2.2,2.15,1.36,7,.36,.28,.04,['#a8946a','#c8b48a','#7a3a2e'],2);pile(-1.6,2.15,1.36,4,.36,.28,.05,['#8a7a5a','#c8b48a'],6);box(.35,2.465,1.40,1.36,.02,.92,mat('#e8e2cc','fabric',var=.06),.004);[box(.35,2.452,1.48+i*.125,1.26,.004,.006,mat('#5a6a74','wall',var=0),0) for i in range(7)];[box(-.28+i*.21,2.452,1.46,.006,.004,.82,mat('#5a6a74','wall',var=0),0) for i in range(7)];[box(-.17+(i*5%6)*.21,2.448,1.505+(i%6)*.125,.16,.004,.085,mat(('#c86a5a','#e0b45a','#6aa08a','#7a8ab8')[i%4],'fabric',var=.08),0) for i in range(12)]
    a=ph*math.tau/4 if True else 0;cyl(.9,.9,2.45,.012,.35,mat('#b8bec0','metal'),seg=10);cyl(.9,.9,2.38,.10,.09,mat('#c8c4b4','gloss'),seg=24);[box(.9+math.cos(a+i*math.pi/2)*.42,.9+math.sin(a+i*math.pi/2)*.42,2.41,.62,.13,.012,wd,.004,rot=(8,0,math.degrees(a+i*math.pi/2))) for i in range(4)]
    k=grp();cyl(0,0,.04,.24,.04,dk,seg=28);cyl(0,0,.08,.03,.36,mat('#a8b0b2','metal'),seg=14);box(0,0,.44,.48,.46,.08,mat('#4a6a62','fabric',var=.2),.03);box(0,.24,.56,.44,.06,.46,mat('#4a6a62','fabric',var=.2),.03);endgrp(k,(.05,1.85,0),8);fcase(2.15,.9,0,-20,.7,.5,.5);fcase(2.15,.9,.5,-12,.6,.42,.32,'#5a2a26')
    wrain(ph,1.2,2.6,3.2,1.0,2.4,14,3) if not day else lamp(1.85,4.4,2.6,420,'#fff0d8',.5,'AREA',look=(0,.4,.6));lamp(1.85,3.4,2.2,8,'#8ab0e0',.5) if not day else 0;motes(ph,22,-1.6,1.6,-.4,1.8,.9,2.3,'#ffe8c0',1.0);lamp(0,-2.2,2.5,15 if not day else 40,'#b8c4e0',1.0,'AREA',look=(0,1.4,.7))
LAMPS=[('bulb',(-.1,.9,1.8)),('win',(1.85,2.5,1.7)),('calc',(-.2,.8,.9)),('fan',(.9,.9,2.4))]
if __name__=='__main__':run2('u_foffice',build,(0,0,640,384),LAMPS,thr=6,feather=4)
