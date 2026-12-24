# ศาลางานศพตอนดึก: กรอบรูปคนยิ้มใต้พวงมาลัย พวงหรีดริบบิ้นแดงที่มีรูสี่เหลี่ยม สมุดเซ็นชื่อ เก้าอี้พลาสติกว่าง เทียน ควันธูป ไฟดวงเดียว
from u_s19lib import *
from u_s15lib import candle,garland
CAM=(.35,-4.15,1.55);LOOK=(-.05,1.0,1.12)
def wreath(x,y,z,R,c,rib,seed,hole=False,rz=0):
    k=grp();r=random.Random(seed);g=('#2e5a3a','#3d6f44','#24462f')
    for q in range(20):a=q*math.tau/20;leaves(math.cos(a)*R,0,math.sin(a)*R,.15,.15,16,.075,g,seed*31+q)
    for q in range(46):a=r.random()*math.tau;rr=R+r.uniform(-.08,.08);ball(math.cos(a)*rr,-.075-r.random()*.03,math.sin(a)*rr,r.uniform(.026,.046),mat(r.choice(c),'fabric',var=.15,scale=14),(1,.7,1))
    m=mat(rib,'gloss',rough=.35,var=.08);w=R*.95;h=.17 if hole else .12
    if hole:# ริบบิ้นถูกตัดเป็นช่อง เห็นพื้นหลังทะลุ
        box(-w*.62,-.10,-h/2,w*.76,.008,h,m,0);box(w*.72,-.10,-h/2,w*.56,.008,h,m,0);box(w*.17,-.10,h*.30,w*.92,.008,h*.20,m,0);box(w*.17,-.10,-h/2,w*.92,.008,h*.18,m,0)
    else:box(0,-.10,-h/2,w*2,.008,h,m,0);[box(-w*.5+i*.12,-.106,-.012+.01*(i%2),.085,.002,.024,mat('#f4e6b0','fabric',var=0),0) for i in range(int(w*8))]
    [tube([(s*.05,-.08,-R-.02),(s*.13,-.10,-R-.18),(s*.10,-.10,-R-.34)],.020,m) for s in(-1,1)];[tube([(s*.18,.05,-R*.6),(s*.32,.12,-R-.75)],.018,mat('#8a6a48','wood')) for s in(-1,1)];return endgrp(k,(x,y,z),rz)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=27,sky=NIGHT,exposure=1.35,seed=196);r=random.Random(2);Y=2.2;X=3.3
    wl=mat('#e4dcc8','wall',var=.12);gd=mat('#d8a840','metal',rough=.25,var=.15);rd=mat('#a83a30','gloss',rough=.35,var=.12);wd=mat('#7a5034','wood',rough=.4,var=.25);dk=mat('#17191d','gloss',rough=.4,var=.06);wt=mat('#f4f0e4','fabric',var=.05)
    tiles(-3.6,3.6,-5,2.2,.50,('#a89a84','#9c8e78','#b2a48e'),'#5a5044',rough=.10,seed=3);wall(Y,-X,X,0,3.2,wl);box(0,-1.2,3.2,7,7,.08,mat('#6a5444','wood',var=.2),0)
    # เสาแดงหัวทอง ช่องโล่งข้าง ๆ เห็นสวนวัดมืด
    for s in(-1,1):
        for y in(-1.2,.9):cyl(s*2.85,y,0,.13,3.2,rd,seg=30);cyl(s*2.85,y,2.72,.13,.36,gd,r2=.24,seg=30);cyl(s*2.85,y,0,.18,.16,wl,seg=30)
        box(s*2.85,-.15,.42,.06,2.1,.07,wd,.01);[cyl(s*2.85,-1.0+i*.28,.10,.020,.34,wd,seg=10) for i in range(7)]
    for i in range(5):tree(-5.6-.4*i,-.4+i*1.3,3.4,1.3,i+2,-.2);tree(5.4+.5*i,-.6+i*1.2,3.2,1.3,i+12,-.2)
    [ball(s*(4.0+.5*(i%3))+.2*math.sin(a2+i),-.3+i*.35,.8+.25*(i%4)+.1*math.cos(a2+i),.012,mat('#c8ff7a','emit',emit=round(max(.05,8*math.sin(a2+i*1.3)),2))) for i in range(6) for s in(-1,1)]
    # ผ้าม่านขาวม่วง จีบ ฉากหลัง
    [cloth(-2.2+i*.55,Y-.10,3.0,.56,2.9,mat(['#e8e0ec','#b8a8cc'][i%2],'fabric',var=.08),ph,.05,5,i) for i in range(9)];[mesh([(-2.4+i*.8,Y-.22,3.02),(-1.6+i*.8,Y-.22,3.02),(-1.72+i*.8,Y-.24,2.78),(-2.0+i*.8,Y-.26,2.66),(-2.28+i*.8,Y-.24,2.78)],[(0,1,2,3,4)],mat('#8a74a8','fabric',var=.1)) for i in range(6)]
    # แท่นคลุมผ้าขาวขอบทอง ดอกไม้เรียงสามชั้น
    for j,(w,h,y) in enumerate(((3.0,.45,1.35),(2.3,.80,1.62),(1.6,1.10,1.86))):box(0,y,0,w,.42,h,wt,.02);box(0,y-.215,h-.09,w,.01,.05,gd,0)
    for i in range(30):x=-1.45+i*.10;c=['#f8f4e8','#f0c040','#f8f4e8','#d890b8'][i%4];ball(x,1.22+.05*(i%2),.50+.03*(i%3),.055,mat(c,'fabric',var=.15,scale=16),(1,.8,.85));i%2==0 and leaves(x,1.28,.48,.09,.07,14,.06,('#3a6a44','#2c5236','#4c8052'),i)
    for i in range(22):x=-1.05+i*.10;ball(x,1.50+.04*(i%2),.85+.03*(i%3),.050,mat(['#f8f4e8','#d890b8','#f8f4e8','#f0c040'][i%4],'fabric',var=.15,scale=16),(1,.8,.85))
    # รูปคนตาย ยิ้ม เสื้อทีมประมง กรอบทอง พวงมาลัย
    def pic(d,w,h):
        d.rectangle((0,0,w,h),fill=(96,150,176));d.rectangle((0,h*.55,w,h),fill=(60,112,130));cx=w/2;d.ellipse((cx-92,h-96,cx+92,h+90),fill=(214,104,58));d.rectangle((cx-20,h-128,cx+20,h-74),fill=(172,112,74));d.ellipse((cx-52,h-236,cx+52,h-104),fill=(182,120,80));d.pieslice((cx-58,h-250,cx+58,h-118),172,368,fill=(24,18,16))
        for s in(-1,1):d.arc((cx+s*22-11,h-182,cx+s*22+11,h-164),190,350,fill=(24,16,14),width=5)
        d.chord((cx-26,h-160,cx+26,h-122),10,170,fill=(246,240,228));d.arc((cx-26,h-160,cx+26,h-122),8,172,fill=(110,54,44),width=4)
    box(0,1.70,1.13,.74,.05,.90,gd,.02);art('tom',240,300,pic,0,1.665,1.58,.62,.78);garland(.0,1.62,2.13,.17,3)
    # พวงหรีดสามพวง พวงขวาใกล้กล้อง ริบบิ้นแดงมีรู
    wreath(-1.95,1.05,1.30,.42,('#f8f4e8','#e8e0ec','#f0c040'),'#5a4a8a',1,False,14);wreath(2.05,1.35,1.25,.38,('#f8f4e8','#d890b8'),'#2f6a5a',2,False,-12);wreath(1.52,-.35,1.12,.44,('#f8f4e8','#f4e8d8','#e8d0c0'),'#c8281e',3,True,-14)
    # โต๊ะสมุดเซ็นชื่อ ปากกา ซองเงินช่วยงาน แก้วน้ำ
    k=grp();box(0,0,.70,1.15,.55,.04,wd,.01);box(0,-.20,.18,1.17,.02,.54,wt,0);box(0,0,0,1.0,.4,.68,wd,0);box(-.12,-.02,.742,.52,.36,.012,mat('#6a3a4a','fabric',var=.1),.004)
    for s in(-1,1):box(-.12+s*.125,-.02,.755,.245,.34,.010,mat('#f8f4e8','fabric',var=.03),.004,rot=(0,-s*3,0));[box(-.12+s*.125,.105-i*.040,.768,.18-(i*37%5)*.014,.003,.001,mat('#4a5a8a','fabric',var=0),0) for i in range(7 if s<0 else 2)]
    tube([(.06,-.10,.775),(.19,-.02,.775)],.006,mat('#2f4a8a','gloss'));[box(.38+.02*i,.05-.03*i,.742+i*.006,.17,.10,.004,mat('#f4e8ea','fabric',var=.05),0,rot=(0,0,8-12*i)) for i in range(3)];cyl(-.45,.10,.742,.034,.10,mat('#b8d0d8','glass',rough=.05),seg=20);candle(.42,-.14,.742,.10,ph,3);endgrp(k,(-1.20,-1.30,0),12)
    # เก้าอี้พลาสติกว่างเป็นแถว
    def pch(x,y,rz,c):
        k=grp();m=mat(c,'gloss',rough=.35,var=.08);box(0,0,.42,.42,.42,.035,m,.015);box(0,-.20,.46,.40,.03,.42,m,.02,rot=(8,0,0));[tube([(sx*.18,sy*.18,.42),(sx*.21,sy*.22,0)],.018,m) for sx in(-1,1) for sy in(-1,1)];endgrp(k,(x,y,0),rz)
    [pch(-.45+i*.56,-.10-.05*(i%2),(4,-5,3)[i],'#d8504a' if i==1 else '#4a7ab8') for i in range(3)];pch(.30,-1.35,-8,'#4a7ab8');pch(2.35,-.9,-30,'#d8504a')
    # กระถางธูป เทียนสองข้าง ควันลอย
    box(0,.86,0,.62,.36,.52,rd,.02);cyl(0,.84,.52,.11,.12,gd,r2=.14,seg=30);[(tube([(-.05+i*.05,.84,.62),(-.05+i*.05,.84,.92)],.004,mat('#a86a4a','wood')),ball(-.05+i*.05,.84,.925,.007,mat('#ff7a3a','emit',emit=round(10+5*math.sin(a2*2+i),2)))) for i in range(3)];[candle(s*.24,.84,.52,.20,ph,i) for i,s in enumerate((-1,1))]
    [mist_card(.03*math.sin(a2+q),.80,1.08+.55*((ph+q/3)%1),.24,.42,'#e8e4ea',.6*math.sin(((ph+q/3)%1)*math.pi),.6,seed=q+2,scale=1.8,side=True) for q in range(3)]
    # หลอดไฟดวงเดียวที่เปิด พัดลมติดเสา
    box(.0,.4,3.12,1.3,.10,.06,dk,.01);box(.0,.4,3.09,1.2,.06,.04,mat('#fff0d0','emit',emit=7),0);lamp(0,.4,3.02,30,'#ffe0b0',(1.2,.2),'AREA',look=(0,.9,.8));lamp(0,.55,.95,3.0+.7*math.sin(a2*2),'#ffa850',.12);lamp(-.85,-1.55,1.05,1.2+.3*math.sin(a2*2+1),'#ffa850',.08)
    lamp(1.3,-2.4,2.6,13,'#ffd0a0',.8,'AREA',look=(1.5,-.3,1.0));lamp(-3.0,-3.4,2.3,24,'#7f98f0',1.3,'AREA',look=(-.8,0,.8));lamp(5,1,3,40,'#4f70d0',2,'AREA',look=(3,1,.6));lamp(-5,1,3,40,'#5f80e0',2,'AREA',look=(-3,1,.6))
LAMPS=[('tube',(0,.4,3.05)),('cand1',(-.24,.84,.78)),('cand2',(.24,.84,.78)),('book',(-.80,-1.35,.90))]
if __name__=='__main__':run2('u_wake',build,(0,0,640,384),LAMPS,thr=6,feather=4)
