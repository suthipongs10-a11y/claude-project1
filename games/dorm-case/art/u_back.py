# ลานหลังตึก: ชานขนของประตูม้วน ไฟหลอดเดียวกะพริบ ถังขยะ ลังผักเปล่า ป้อมคนขับ แมวบนลัง แอ่งน้ำ · VEG=1 มีรถผักคันที่สองถอยเข้ามา
from u_s17lib import *
from u_s14lib import shutter
CAM=(.0,-6.6,1.75);LOOK=(.05,1.0,1.52)
def crate(x,y,z,rz=0,c='#3f8a6a',veg=0,seed=0):
    k=grp();m=mat(c,'gloss',rough=.45,var=.12);r=random.Random(seed)
    for zz in(.02,.12,.22):[box(0,s*.17,zz,.52,.018,.065,m,.004) for s in(-1,1)];[box(s*.26,0,zz,.018,.34,.065,m,.004) for s in(-1,1)]
    [box(a*.255,b*.165,0,.03,.03,.29,m,.004) for a in(-1,1) for b in(-1,1)];box(0,0,.01,.50,.33,.015,m,0)
    if veg:[ball(r.uniform(-.18,.18),r.uniform(-.10,.10),.24,.085,mat(r.choice(['#5a9a44','#7ab858','#4a8a3c','#8ac468']),'fabric',var=.25,scale=9),(1.1,1,.8)) for i in range(9)]
    return endgrp(k,(x,y,z),rz)
def cat(x,y,z,ph,rz=0,c='#d89a50'):
    k=grp();m=mat(c,'fabric',var=.25,scale=11);d=mat('#17120e','gloss');a2=math.tau*ph;b=1+.03*math.sin(a2);loft([(0,0,.02,.085,.12,.01,5,0),(.10,0,.0,.075*b,.09*b,.01,5,0),(.20,0,-.03,.05,.055,0,5,0)],m,26);ball(0,-.055,.255,.058,m);[mesh([(q*.018,-.05,.30),(q*.052,-.045,.285),(q*.042,-.05,.345)],[(0,1,2)],m) for q in(-1,1)];[ball(q*.022,-.108,.262,.008,mat('#d8ff8a','emit',emit=5 if int(ph*8)!=5 else .1)) for q in(-1,1)];ball(0,-.112,.243,.006,d);tube([(.05,.10,.03),(.14,.10,.03),(.17+.03*math.sin(a2),.04,.05),(.15+.05*math.sin(a2),-.02,.07)],.016,m);return endgrp(k,(x,y,z),rz)
def build(ph=0,day=False,veg=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=29,sky=('#0a1230','#2c3560',.8),exposure=1.35,seed=184);r=random.Random(6)
    wl=mat('#6e685e','concrete',var=.30,scale=1.2);cn=mat('#7c7a74','concrete',var=.28);st=mat('#8f9a9c','metal',rough=.32,var=.18);dk=mat('#17191d','gloss',rough=.4,var=.06);yl=mat('#d8a838','gloss',rough=.5,var=.2);X=5.2;Y=3.0
    wet(-9,9,-9,Y+.1,ph,((-1.9,-2.2,1.0,.42),(1.3,-3.0,.9,.34),(2.8,-.9,.6,.28)),False,'#3a3e44',7);wall(Y,-X,X+.2,0,5.4,wl,holes=[(-1.5,1.05,1.7,3.5),(2.3,1.05,3.2,3.1)]);city(26,-24,24,-4,8,17,5,.34)
    # ชานขนของ บันได ขอบเหลืองดำ ยางกันชน
    box(.35,Y-.75,0,5.3,1.5,1.05,cn,.02);[box(-2.2+i*.30,Y-1.505,.93,.16,.012,.10,yl if i%2 else dk,0,rot=(0,28,0)) for i in range(18)];[box(x,Y-1.55,.42,.18,.10,.42,mat('#121316','fabric',var=.15),.02) for x in(-1.35,.1,1.55)]
    for i in range(5):box(-2.66-.27*i,Y-.75,0,.28,1.1,.84-.21*i+.0,cn,.012) if .84-.21*i>.05 else None
    tube([(-2.45,Y-1.35,1.05),(-2.45,Y-1.35,1.95),(-3.5,Y-1.35,1.05),(-3.5,Y-1.35,.1)],.022,yl)
    # ประตูม้วน ยกขึ้นครึ่งหนึ่ง ข้างในมีไฟอุ่น
    box(.1,Y+2.2,1.05,3.4,.05,2.6,mat('#4e4438','wall',var=.2),0);box(.1,Y+1.1,1.03,3.4,2.2,.03,cn,0);up=1.02;shutter(.1,Y+.02,1.05+up,3.2,2.45-up,mat('#7f8c8e','metal',rough=.4,var=.2));box(.1,Y-.05,1.03+up,3.2,.06,.07,dk,.004);lamp(.1,Y+1.4,2.7,46,'#ffb868',(2.2,.6),'AREA',look=(.1,Y-.4,1.0));[box(-.9+i*.62,Y+1.2,1.05,.50,.45,.42+.1*(i%2),mat(['#a07a50','#8f6c48','#b08a5c','#987048'][i],'fabric',var=.2),.01) for i in range(4)]
    # ประตูบันไดหลัง
    box(2.75,Y+.06,1.05,.92,.05,2.05,mat('#4f6a62','metal',rough=.45,var=.25),.01);box(2.75,Y+.02,2.30,.34,.03,.42,mat('#8fe0c0','emit',emit=.55),.004);tube([(2.44,Y,2.05),(2.44,Y-.03,2.2)],.016,st);thai('บันไดหลัง',2.75,Y-.02,3.28,.17,'#e8e0c8',emit=.35);box(2.75,Y-.004,3.18,1.0,.02,.28,mat('#2f4a44','metal',rough=.5),.006)
    # ไฟหลอดเดียวเหนือชาน กะพริบ แมลง
    fl=[1,1,.25,1,1,.12,.8,1][int(ph*8)%8];box(.1,Y-.55,3.86,1.9,.16,.07,st,.01);box(.1,Y-.55,3.82,1.7,.06,.04,mat('#e6f6ff','emit',emit=round(9*fl,2)),.004);[tube([(.1+s*.7,Y-.55,3.93),(.1+s*.7,Y,4.25)],.012,st) for s in(-1,1)];lamp(.1,Y-.62,3.74,120*fl+8,'#dcf0ff',(1.6,.2),'AREA',look=(.1,Y-1.8,0));[ball(.1+.5*math.cos(a2*1+i*1.7)+.1*i,Y-.6+.2*math.sin(a2+i*2),3.66+.08*math.sin(a2*2+i),.012,mat('#e8f0e0','emit',emit=1.4)) for i in range(6)]
    # กล้อง ท่อ แอร์คอมเพรสเซอร์ พัดลม สายไฟ
    box(-1.95,Y-.18,4.0,.12,.36,.12,mat('#d8dcd8','gloss',rough=.3),.02);cyl(-1.95,Y-.38,4.06,.04,.05,dk,rot=(90,0,0),seg=18);ball(-1.90,Y-.375,4.09,.012,mat('#ff3a2a','emit',emit=22 if int(ph*8)%4<2 else 1));[tube([(x,Y-.08,0),(x,Y-.08,5.4)],R,st) for x,R in((-2.35,.06),(-2.20,.035),(2.02,.05))]
    for ax,az in((3.35,3.75),(-3.7,3.4)):
        box(ax,Y-.32,az,1.0,.5,.72,mat('#c8ccc4','metal',rough=.45,var=.2),.03);ring(ax-.12,Y-.58,az+.36,.27,.014,st);[tube([(ax-.12,Y-.585,az+.36),(ax-.12+.27*math.cos(i*math.pi/6),Y-.585,az+.36+.27*math.sin(i*math.pi/6))],.004,st) for i in range(12)];[box(ax-.12+.13*math.cos(a2*2+i*math.tau/3),Y-.572,az+.30+.13*math.sin(a2*2+i*math.tau/3),.22,.008,.11,dk,.02,rot=(0,-math.degrees(a2*2+i*math.tau/3),0)) for i in range(3)]
    q=(ph*2)%1;ball(3.35,Y-.55,3.72-q*q*3.5,.016,mat('#bcd8f0','emit',emit=1.2),(1,1,2.2))
    # ป้อมคนขับรถ ขวา ไฟเหลือง
    bx=3.95;by=.85;box(bx,by,0,1.35,1.2,.95,mat('#3f5f5a','metal',rough=.5,var=.25),.02);[box(bx+sx*.64,by+sy*.56,.95,.07,.07,1.25,dk,.006) for sx in(-1,1) for sy in(-1,1)];box(bx,by,2.18,1.65,1.5,.09,mat('#8a4438','metal',rough=.5,var=.25),.02);box(bx,by+.58,.95,1.3,.03,1.25,mat('#c89a5a','wall',var=.15),0);ball(bx,by,2.06,.05,mat('#ffd08a','emit',emit=26));lamp(bx,by-.05,1.96,22,'#ffb860',.08);box(bx-.25,by+.54,1.35,.26,.03,.36,mat('#2f4a6a','fabric'),.004);box(bx+.22,by+.54,1.45,.24,.02,.30,mat('#efe6cc','fabric',var=.06),0);box(bx,by-.50,.95,1.3,.24,.04,cn,.006);mug(bx-.35,by-.48,.99,'#d8a04a',.045);[ball(bx-.35+.02*math.sin(a2+i*2),by-.48,1.13+.06*i+.06*ph,.016,mat('#f0e8d8','emit',emit=.18),(1,.4,1.5)) for i in range(3)]
    # ถังขยะ ถุงดำ ลังผัก แมว รถเข็น
    for i,(x,c) in enumerate(((-3.95,'#2f6a4a'),(-3.15,'#3a5a8a'))):loft([(0,x,.35,.27,.27,0,5,0),(.80,x,.35,.34,.34,0,5,0)],mat(c,'gloss',rough=.45,var=.18),30);box(x,.35,.80,.74,.74,.06,mat(c,'gloss',rough=.4,var=.1),.02,rot=(0,0 if i else -7,0));[cyl(x+s*.25,.62,.07,.07,.05,dk,rot=(0,90,0),seg=18) for s in(-1,1)]
    for x,y,s in((-3.55,-.35,.34),(-4.35,-.30,.30),(-2.75,.0,.26)):ball(x,y,s*.62,s,mat('#1d2024','gloss',rough=.28,var=.2,scale=7),(1.1,1,.80));ball(x,y,s*1.36,s*.16,mat('#1d2024','gloss',rough=.3),(1,1,1.6))
    if veg:drizzle(170,ph,(-6,6),(-4.5,1.5),6.0,e=.5,w=.0034)
    if not veg:
        crate(1.95,.62,0,8,'#3f8a6a');crate(1.98,.62,.29,-5,'#c86a3a');crate(1.93,.63,.58,6,'#3f8a6a',1,4);crate(2.55,.30,0,-18,'#4a7ab0',1,7);cat(2.52,.30,.30,ph,-22);[tube([(r.uniform(.6,2.9),r.uniform(-1.2,.0),.012),(r.uniform(.6,2.9),r.uniform(-1.2,.0),.012)][:1]*2,.001,dk) for i in range(0)];[ball(r.uniform(.7,2.9),r.uniform(-1.6,.1),.012,.05,mat(r.choice(['#5a9a44','#7ab858']),'fabric',var=.2),(1.3,.8,.18)) for i in range(9)]
        k=grp();box(0,0,.18,.52,.82,.035,st,.006);[tube([(s*.22,.40,.2),(s*.22,.52,1.02)],.014,st) for s in(-1,1)];tube([(-.22,.52,1.02),(.22,.52,1.02)],.014,st);[cyl(a*.22,b*.33,.07,.07,.04,dk,rot=(0,90,0),seg=18) for a in(-1,1) for b in(-1,1)];endgrp(k,(-1.75,.25,0),24)
    else:
        k=grp();truck('#cfd6cc','#5a8a6a',.92,1.6+1.2*(int(ph*8)%4<2),None,False,None,4.2);endgrp(k,(-.55,-1.35,0),180-14) if False else endgrp(k,(-.35,-.95,0),0)
        for i in range(3):crate(1.75+.6*(i%2),.62+.1*i,0 if i<2 else .29,8-9*i,['#3f8a6a','#c86a3a','#4a7ab0'][i],i!=1,i)
        for i in range(4):q=(ph+i/4)%1;mist_card(-1.25-.5*q+.1*i,-1.25-.35*q,.40+.35*q,.9+.9*q,.45+.4*q,'#d8a898',.42*math.sin(q*math.pi)+.02,.35,seed=i,scale=.8,side=True)
    # โคมถนนไกล ควันบาง ไฟเติม
    for i in range(4):q=(ph+i/4)%1;mist_card(-3+i*2.1+.6*q,-.8+i*.5,.35,3.4,.7,'#9fb4d8',.16*math.sin(q*math.pi)+.05,.4,seed=i)
    lamp(-5,-4,3.6,70,'#ffb060',.5,'AREA',look=(-2.4,.6,.4));lamp(5,-5,3.4,60,'#6f98ff',1.6,'AREA',look=(1.6,1.6,1));lamp(0,-6,4.2,60,'#90a8e8',2.4,'AREA',look=(0,1.8,1.2))
LAMPS=[('tube',(.1,2.45,3.84)),('booth',(3.95,.85,2.0)),('door',(2.75,3.0,2.5)),('dock',(.1,3.2,1.6)),('cam',(-1.9,2.6,4.08))]
if __name__=='__main__':run2('u_back',build,(0,0,640,384),LAMPS,thr=6,feather=4)
