# ห้องอัดเสียงเก่าชั้นสี่: ไมค์ใหญ่หลังแผ่นกรองลม โฟมลิ่ม ไฟแดงหน้าห้อง กระจกเห็นเครื่องผสมเสียง ขาตั้งโน้ตรองด้วยกระดาษพับ ฝุ่นหนา
from u_s20lib import *
CAM=(.02,-2.05,1.55);LOOK=(.06,.9,1.27)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=28,sky=NIGHT,exposure=1.7,seed=203);r=random.Random(9)
    wl=mat('#3a3c42','wall',var=.15);dk=mat('#15171b','gloss',rough=.35,var=.05);st=mat('#b8bec2','metal',rough=.2,var=.1);wd=mat('#7a5236','wood',rough=.35,var=.28);X=2.0;Y=1.75;fm=[mat(c,'fabric',rough=.9,var=.18,scale=9) for c in('#5a7280','#4a6070','#8a5a5e')]
    planks(-2.3,2.3,-4,2,('#5a4232','#4e392b','#644a38'),.16,rough=.35);cyl(0,.1,0,1.05,.012,mat('#6a3434','fabric',var=.2,scale=16),seg=60);wall(Y,-X,X,0,2.5,wl,holes=[(.30,1.05,1.55,1.95)]);[box(s*(X+.05),-1,0,.1,6,2.5,wl,0) for s in(-1,1)];box(0,-1,2.5,4.2,6,.08,mat('#23252a','wall'),0)
    # โฟมลิ่มบนผนังหลังและข้าง
    def wedge(x,y,z,rz,m,v):
        k=grp();[box(0,0,-.13+q*.066,.27,.05,.050,m,.020) if v else box(-.10+q*.066,0,-.135,.050,.05,.27,m,.020) for q in range(4)];endgrp(k,(x,y,z),rz)
    for i in range(14):
        for j in range(8):
            x=-1.86+i*.286;z=.24+j*.286
            if .12<x<1.74 and .86<z<2.12:continue
            wedge(x,Y-.05,z,0,fm[(i*2+j*3)%7==0 and 2 or (i+j)%2],(i+j)%2)
    for s in(-1,1):
        for i in range(7):
            for j in range(8):wedge(s*(X-.03),Y-.24-i*.286,.24+j*.286,90,fm[(i*3+j)%8==0 and 2 or (i+j)%2],(i+j)%2)
    # กระจกห้องควบคุม: คอนโซล ไฟระดับ เงาเก้าอี้ว่าง
    [box(.925,Y-.03,z,1.36,.12,.06,wd,.008) for z in(1.0,1.95)];[box(x,Y-.03,1.0,.06,.12,1.0,wd,.008) for x in(.27,1.58)];box(.92,Y+1.5,.4,2.6,.05,2.2,mat('#1c2830','wall',var=.1),0);box(.92,Y+.55,1.02,1.5,.5,.06,dk,.01,rot=(14,0,0))
    for i in range(12):
        h=.25+.75*abs(math.sin(a2*2+i*.9))*(1 if i<8 else .3)
        for q in range(7):on=q/7<h;box(.36+i*.10,Y+.74,1.12+q*.032,.055,.01,.022,mat(('#5ee0a0' if q<4 else '#ffc050' if q<6 else '#ff5a4a') if on else '#1a2a2a','emit',emit=1.6 if on else .1),0)
    monitor(.72,Y+1.0,1.62,.44,ph,'wave','bt',0,1.0);ochair(1.32,Y+.95,20,'#3a4a52',1.35);lamp(1.0,Y+.9,1.95,5,'#8ff0dc',.6,'AREA',look=(.9,Y+.4,1.0));box(.925,Y-.02,1.03,1.28,.006,.93,mat('#9ac4c8','glass',rough=.01),0)
    # ไฟแดงเหนือกระจก ป้าย
    on=int(ph*8)%4<2;box(.925,Y-.06,2.13,.46,.08,.15,dk,.010);art('onair'+str(int(on)),260,72,lambda d,w,h:(d.rectangle((0,0,w,h),fill=(150,24,20) if on else (54,14,14)),d.text((30,2),'กำลังอัด',font=F(50),fill=(255,236,220) if on else (130,70,66))),.925,Y-.105,2.205,.42,.115,emit=3.0 if on else .8);lamp(.925,Y-.25,2.1,3.5 if on else .8,'#ff4a3a',.2)
    # ไมค์: ขาตั้ง แขน ช็อกเมาต์ แผ่นกรองลม
    k=grp();cyl(0,0,0,.17,.022,dk,seg=36,bev=.006);cyl(0,0,.02,.012,1.18,st,seg=14);cyl(0,0,1.0,.022,.08,dk,seg=16);tube([(0,0,1.18),(-.05,-.02,1.33),(-.06,-.05,1.36)],.010,st)
    ring(-.02,-.06,1.44,.082,.006,dk,rot=(0,0,0));ring(-.02,-.06,1.55,.082,.006,dk,rot=(0,0,0));[tube([(-.02+.080*math.cos(q*math.tau/8),-.06+.080*math.sin(q*math.tau/8),1.44+(q%2)*.11),(-.02+.036*math.cos(q*math.tau/8+.4),-.06+.036*math.sin(q*math.tau/8+.4),1.495)],.0025,mat('#c84a3e','fabric')) for q in range(8)]
    cyl(-.02,-.06,1.40,.034,.12,mat('#c8b48a','metal',rough=.22,var=.08),seg=30,bev=.004);cyl(-.02,-.06,1.52,.036,.12,mat('#8a8e90','metal',rough=.35,var=.35,scale=40),seg=30,bev=.012);[ring(-.02,-.06,1.53+q*.018,.0368,.0014,st,rot=(0,0,0)) for q in range(6)];ball(-.02,-.095,1.47,.005,mat('#5ee0c0','emit',emit=12))
    ring(-.02,-.27,1.56,.095,.006,dk);cyl(-.02,-.27,1.56,.092,.002,mat('#22262c','glass',rough=.6),rot=(90,0,0),seg=40);tube([(-.02,-.27,1.465),(.03,-.20,1.30),(.0,0,1.12)],.005,dk);tube([(-.02,-.05,1.40),(.05,.04,1.15),(.03,.03,.40),(.12,.10,.02),(.6,.5,.012),(1.3,.9,.012)],.007,dk);endgrp(k,(-.10,-.05,0),0)
    # ขาตั้งโน้ตบทพูด ขาหนึ่งรองกระดาษพับ
    k=grp();cyl(0,0,.22,.010,.92,st,seg=12);[tube([(0,0,.30),(.24*math.cos(q*math.tau/3+.5),.24*math.sin(q*math.tau/3+.5),.012)],.009,st) for q in range(3)];box(0,-.03,1.10,.46,.012,.32,dk,.006,rot=(-18,0,0));box(0,-.075,1.095,.44,.06,.012,dk,.004);[box(-.10+q*.20,-.062-.004*q,1.115,.19,.003,.27,mat('#f2ecd8','fabric',var=.06),0,rot=(-18,0,(-2,3)[q])) for q in range(2)];[box(-.10+q*.20,-.055+.0085*j,1.17+j*.028,.13,.003,.006,mat('#6a6e78','fabric',var=0),0,rot=(-18,0,0)) for q in range(2) for j in range(6)]
    x,y=.24*math.cos(2*math.tau/3+.5),.24*math.sin(2*math.tau/3+.5);box(x,y,0,.13,.10,.020,mat('#f4eedc','fabric',var=.05),.002,rot=(0,0,22));box(x+.01,y-.008,.020,.11,.08,.008,mat('#e8e0c8','fabric',var=.05),.002,rot=(0,0,12));endgrp(k,(.66,-.28,0),-16)
    # เก้าอี้สูง หูฟังห้อย ขวดน้ำฝุ่นจับ สมุดจองห้อยผนัง
    sx,sy=-.98,.42;cyl(sx,sy,.62,.17,.05,wd,seg=34,bev=.012);[tube([(sx+.10*math.cos(q*math.tau/4+.4),sy+.10*math.sin(q*math.tau/4+.4),.62),(sx+.20*math.cos(q*math.tau/4+.4),sy+.20*math.sin(q*math.tau/4+.4),0)],.014,wd) for q in range(4)];ring(sx,sy,.26,.165,.008,st,rot=(0,0,0));headset(sx,sy-.02,.74,24,'#22262c',1.25,'#1c5a4c',True)
    k=grp();box(0,0,0,.24,.016,.33,mat('#4a7a8a','fabric',var=.12),.006);box(.005,-.011,.012,.215,.008,.305,mat('#efe8d4','fabric',var=.05),0);[box(.005,-.017,.27-j*.028,.17,.002,.004,mat('#7a8088','fabric',var=0),0) for j in range(9)];tube([(0,0,.33),(0,.02,.42)],.003,st);tube([(.13,-.01,.31),(.15+.004*math.sin(a2),-.02,.18),(.145+.010*math.sin(a2),-.02,.06)],.003,mat('#e8e0c8','fabric'));tube([(.145+.010*math.sin(a2),-.02,.06),(.145+.014*math.sin(a2),-.02,-.06)],.005,mat('#d8604a','gloss'));endgrp(k,(-.62,Y-.12,1.18),2)
    # แสง: โคมเพดานส่องไมค์ ฝุ่นลอย
    cyl(-.05,-.35,2.30,.075,.16,dk,r2=.055,seg=26);cyl(-.05,-.35,2.292,.062,.006,mat('#ffe6c0','emit',emit=22),seg=26);lamp(-.05,-.35,2.27,150,'#ffd8a4',.05,'SPOT',look=(-.10,.0,.7),spot=48);[ball(-.45+.9*r.random(),-.5+.8*r.random(),.7+1.4*((r.random()-ph*.25)%1),.0026,mat('#ffe8c0','emit',emit=.9)) for i in range(20)];mist_card(-.08,-.1,1.45,1.15,1.7,'#ffdcae',.05,.3,seed=3)
    lamp(-.9,-1.0,2.42,34,'#ffdcb4',1.6,'AREA',look=(-.6,1.6,.9));lamp(-1.7,-1.9,2.1,26,'#6f98d8',1.0,'AREA',look=(-.8,.8,.9));lamp(1.7,-1.8,2.1,20,'#ff9a78',1.0,'AREA',look=(.7,.4,.8))
LAMPS=[('air',(.925,1.65,2.2)),('spot',(-.05,-.35,2.29)),('desk',(.92,2.5,1.2))]
if __name__=='__main__':run2('u_booth',build,(0,0,640,384),LAMPS,thr=6,feather=4)
