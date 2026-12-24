# หน้าศูนย์ตอนเช้า ฝนหยุดแล้ว: แดดแรกบนถนนเปียก รถกาแฟเปิดไฟ เก้าอี้พลาสติกซ้อนกัน เศษหมายที่ฉีกในถัง ร่มลายกบกาง คนเดินกลับบ้าน
from u_s20lib import *
CAM=(.10,-4.6,1.60);LOOK=(-.05,2.6,1.35)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=27,sky=('#ff9a6a','#8fb4e8',1.0),exposure=1.0,seed=206);r=random.Random(8)
    st=mat('#a8b0b4','metal',rough=.25,var=.1);dk=mat('#17191d','gloss',rough=.35,var=.05);wd=mat('#7a5236','wood',rough=.4,var=.28);br=mat('#d8ae54','metal',rough=.25)
    wet(-9,9,-6,16,ph,((-1.2,-.8,1.3,.5),(1.6,1.4,1.1,.45),(-.2,3.6,1.5,.6)),True,'#4a4e58',4)
    # เมืองไกล ดวงอาทิตย์ เมฆบาง สายไฟ
    ball(-.9,60,7.6,3.0,mat('#ffe2a0','emit',emit=9));[mist_card(-14+i*7+.5*math.sin(a2+i),40+i,8+1.8*(i%3),17,2.2,'#ffc8a0',.42,1.2,seed=i) for i in range(5)]
    for i in range(16):h=r.uniform(3.5,10);x=-16+i*2.2;box(x,24+r.uniform(-3,3),0,r.uniform(1.4,2.2),2,h,mat(r.choice(['#7a6a86','#6a6488','#8a7484']),'wall',var=.08),0);[box(x+r.uniform(-.6,.6),21.0,r.uniform(1,h-.5),.16,.05,.22,mat('#ffe0a0','emit',emit=1.6),0) for q in range(3)]
    for q in range(3):tube([(-9+i*1.5,7+q*.2,4.7+q*.22-.30*math.sin((i%6)/6*math.pi)) for i in range(13)],.016,dk)
    for x in(-6.0,3.2):cyl(x,7.2,0,.10,5.4,mat('#8a8478','concrete',var=.2),seg=18);box(x,7.2,4.8,1.2,.09,.09,wd,.01)
    # อาคารศูนย์ด้านซ้าย: ประตูกระจกเปิด แสงในโถง ป้าย
    wl=mat('#c8b49a','wall',var=.16);box(-4.3,3.2,0,3.6,7.6,6.5,wl,0);box(-2.47,1.2,0,.08,2.0,2.5,mat('#ffdca8','emit',emit=1.3),0);[box(-2.42,1.2+s*1.0,0,.10,.08,2.6,st,.006) for s in(-1,0,1)];box(-2.42,1.2,2.55,.10,2.2,.10,st,.006);box(-2.0,1.2,2.80,1.0,2.6,.09,mat('#4a6a7a','metal',rough=.4,var=.15),.01);[box(-2.46,4.0+i*1.3,1.1+j*2.4,.08,.8,1.3,mat('#a8d0e8','gloss',rough=.06,var=.05),0) for i in range(3) for j in range(2)];lamp(-2.2,1.2,1.7,38,'#ffd8a0',(1.6,1.6),'AREA',look=(.6,.6,0))
    # เก้าอี้พลาสติกซ้อนกันสองตั้ง
    for x,y,n,c in((-1.72,-.35,6,'#3a6a9a'),(-1.20,-.05,5,'#a8483a')):
        for i in range(n):k=grp();m=mat(c,'gloss',rough=.35,var=.10);box(0,0,.42,.42,.40,.03,m,.02);box(0,.20,.45,.40,.03,.46,m,.03,rot=(-8,0,0));i==0 and [tube([(a*.17,b*.16,.42),(a*.21,b*.20,0)],.018,m) for a in(-1,1) for b in(-1,1)];endgrp(k,(x,y,i*.085),14 if x<-1.5 else -10)
    # รถกาแฟ: กันสาดลายทาง หลอดไฟ หม้อต้มมีไอ แก้วซ้อน
    k=grp();box(0,0,.42,1.70,.80,.62,mat('#3f7a6a','gloss',rough=.35,var=.14),.02);box(0,-.02,1.04,1.84,.94,.05,wd,.010);[(cyl(s*.62,-.30,.24,.24,.06,dk,rot=(0,90,0) if 0 else (90,0,0),seg=34),cyl(s*.62,-.335,.24,.14,.02,st,rot=(90,0,0),seg=26)) for s in(-1,1)];[box(-.60+i*.40,-.405,.52,.34,.02,.42,mat('#ecdcb0','gloss',rough=.4,var=.06),.010) for i in range(4)];[tube([(a*.82,b*.36,1.06),(a*.82,b*.36,2.10)],.018,st) for a in(-1,1) for b in(-1,1)]
    for i in range(10):x0=-.95+i*.19;mesh([(x0,-.72,1.98),(x0+.19,-.72,1.98),(x0+.19,.46,2.22),(x0,.46,2.22)],[(0,1,2,3)],mat('#d8604a' if i%2 else '#f4ead2','fabric',var=.06));mesh([(x0,-.72,1.98),(x0+.19,-.72,1.98),(x0+.095,-.73,1.86+.008*math.sin(a2+i))],[(0,1,2)],mat('#d8604a' if i%2 else '#f4ead2','fabric',var=.06))
    [ball(-.80+i*.27,-.62,1.86-.05*math.sin(i/6*math.pi),.026,mat('#ffd894','emit',emit=16 if (int(ph*8)+i)%7 else 9)) for i in range(7)];cyl(-.42,.05,1.09,.15,.26,st,seg=34,bev=.01);cyl(-.42,.05,1.35,.09,.03,dk,seg=24);[mist_card(-.42,.0,1.50+.16*((ph+q*.5)%1),.36,.46,'#fff4e4',.6*math.sin(((ph+q*.5)%1)*math.pi),1.0,seed=q+2,scale=2.0) for q in range(2)];[cyl(.10+i*.14,-.16,1.09,.036,.12+.05*(i%3),mat('#f4eee0','fabric',var=.04),r2=.044,seg=22) for i in range(5)];mug(-.02,-.30,1.09,'#d8604a',.042);endgrp(k,(1.62,.65,0),-14);lamp(1.5,.0,1.75,22,'#ffc880',.4)
    # คนเดินกลับบ้าน ลูกหว้าหลังรถเข็น ร่มลายกบ ถังมีเศษกระดาษ
    b=.02*math.sin(a2);person(2.10,1.75,0,168,.92,'#c8604a','#2a2c34','#17110f',True,face=1,arm=0);person(-.42,5.2,abs(b),4,.95,'#5a7a52','#2a2c34','#b8b4aa');person(.30,6.3,abs(b),-3,.90,'#a8803a','#3a3230','#c8c4ba',True);person(.95,8.4,abs(b),2,.96,'#3f6a8a','#24282e','#17110f');person(-.95,7.6,abs(b),6,.88,'#8a4a6a','#2a2c34','#8a867e',True)
    person(-.98,-1.35,0,160,.96,'#4a5668','#23272f','#15110f',True,face=1,arm=0,skin='#c08a62')
    k=grp();gm=mat('#5aa060','fabric',rough=.5,var=.12);tube([(0,0,0),(0,0,.86),(.03,0,.92),(.075,0,.92),(.09,0,.87)],.011,dk);loft([(.10,0,0,.012,.012,0,8,0),(.40,0,0,.050,.050,.14,8,0),(.66,0,0,.062,.062,.18,8,1),(.70,0,0,.020,.020,0,8,0)],gm,40);[(ball(sx*.034,-.052,.60,.024,mat('#f4f0e4','gloss')),ball(sx*.034,-.073,.602,.012,dk)) for sx in(-1,1)];endgrp(k,(-.70,-1.48,.02),0)
    cyl(.52,-.35,0,.15,.42,mat('#6a7a80','metal',rough=.4,var=.2),r2=.18,seg=30);[box(.52+r.uniform(-.09,.09),-.35+r.uniform(-.09,.09),.38+.02*i,.10,.07,.003,mat('#f4efe0','fabric',var=.04),0,rot=(r.uniform(-30,30),r.uniform(-30,30),r.uniform(0,90))) for i in range(8)];box(.18,-1.05,.008,.10,.07,.003,mat('#f4efe0','fabric'),0,rot=(0,0,24))
    # นกบนสายไฟ หยดน้ำจากชายคา
    [ball(-1.5+i*.5,7.1,4.56-.02*(i%2),.075,dk,(1,1.3,1)) for i in range(4)];[ball(-1.55,.2+i*.42,2.78-2.7*((ph*1+i*.23)%1)**1.6,.014,mat('#fff0d8','emit',emit=2),(1,1,2)) for i in range(5)]
    lamp(-2,30,12,9000,'#ffb070',6,'AREA',look=(0,0,.5));lamp(0,-5,4.5,150,'#a8c0f0',3,'AREA',look=(0,1,.8));lamp(3.6,-2.5,3,70,'#ffd0a0',1.6,'AREA',look=(1.4,.8,1))
LAMPS=[('door',(-2.45,1.2,1.4)),('cart',(1.6,.1,1.85)),('sun',(-.9,58,7.6))]
if __name__=='__main__':run2('u_dawn',build,(0,0,640,384),LAMPS,thr=6,feather=4)
