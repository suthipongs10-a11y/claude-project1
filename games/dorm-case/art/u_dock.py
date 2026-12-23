# ท่ารับของหลังตึกกายวิภาค กลางคืนฝนปรอย: ทางลาด ประตูม้วน รถตู้ขาวไม่มีป้าย โคมผนังกับแมลงเม่า โต๊ะเหล็กมีสมุดผูกเชือก
from blib import *
from u_s13lib import *
CAM=(-.35,-7.4,1.95);LOOK=(.15,1.5,1.35)
def van():# หันท้ายเข้าหาทางลาด ยาวตามแกน x ท้ายอยู่ทางซ้าย
    w=mat('#dfe5e6','gloss',rough=.26,var=.07,scale=2);dk=mat('#15181c','gloss',rough=.25,var=.05);gl=mat('#1a2a3a','gloss',rough=.05,var=0);ch=mat('#aab4ba','metal',rough=.25);rb=mat('#141518','fabric',var=.1)
    # ลำตัวจากหน้าตัดด้านข้าง ยื่นตามกว้าง
    prof=[(-1.95,.42),(-2.0,1.0),(-1.93,1.75),(-1.72,1.98),(.7,2.02),(1.15,1.9),(1.72,1.22),(2.32,1.02),(2.45,.7),(2.42,.42)];n=len(prof);hw=.86
    vs=[];
    for y,k in((-hw,1),(-hw+.1,2),(hw-.1,2),(hw,1)):
        for x,z in prof:vs.append((x*(1 if k==2 else .985),y,(z if k==2 or z<1.3 else z-.07)))
    fs=[tuple(range(n)),tuple(range(4*n-1,3*n-1,-1))]
    for a in range(3):
        for i in range(n):j=(i+1)%n;fs.append((a*n+i,(a+1)*n+i,(a+1)*n+j,a*n+j))
    o=mesh(vs,fs,w);o.modifiers.new('b','BEVEL').width=.03
    # กระจกข้าง หน้า ประตูเลื่อน
    mesh([(.62,-.875,1.2),(1.52,-.875,1.2),(1.1,-.87,1.74),(.62,-.87,1.8)],[(0,1,2,3)],gl);mesh([(-1.72,-.875,1.24),(-.62,-.875,1.24),(-.62,-.87,1.76),(-1.68,-.87,1.76)],[(0,1,2,3)],gl)
    for x in(-.52,.52,1.62):box(x,-.876,.5,.012,.006,1.25 if x<1.6 else .6,mat('#9aa2a6','gloss'),0)
    box(-.0,-.88,1.06,1.0,.014,.02,ch,0);box(.42,-.89,1.0,.13,.03,.035,ch,.008);box(.68,-.89,1.0,.13,.03,.035,ch,.008);box(.25,-.878,.5,4.2,.02,.1,dk,.006)
    for x in(-1.25,1.55):
        cyl(x,-.8,.36,.34,.22,rb,rot=(90,0,0),seg=40,bev=.03);cyl(x,-.915,.36,.2,.02,ch,rot=(90,0,0),seg=30,bev=.006);cyl(x,-.93,.36,.06,.02,dk,rot=(90,0,0),seg=18)
        for i in range(6):a=i*math.tau/6;box(x+math.cos(a)*.12,-.928,.34+math.sin(a)*.12,.05,.006,.04,dk,.006)
        ring(x,-.865,.38,.385,.022,dk)
        cyl(x,.8,.36,.34,.2,rb,rot=(90,0,0),seg=30)
    # ท้ายรถ: ประตูสองบาน ไฟท้าย ป้ายทะเบียนเปล่า
    box(-1.99,0,.55,.03,1.55,.02,dk,0);box(-1.985,0,.6,.02,.012,1.2,mat('#8a9296','gloss'),0)
    for s in(-1,1):box(-1.965,s*.42,1.22,.03,.62,.5,gl,.02);box(-1.99,s*.77,.86,.05,.1,.34,mat('#d8382c','emit',emit=1.3),.012);box(-2.02,s*.07,.98,.04,.05,.13,ch,.008)
    box(-2.0,0,.66,.02,.36,.11,mat('#e8e4d4','wall',var=.05),.004);box(-2.05,0,.4,.14,1.66,.13,dk,.03)
    # ไฟหน้า กระจกมองข้าง
    ball(2.36,-.62,.86,.11,mat('#fff2d0','gloss',rough=.1),(.6,1,.9));box(1.42,-1.0,1.24,.08,.16,.18,dk,.03)
    box(-.2,0,2.02,1.2,.9,.03,mat('#c8d0d2','gloss'),.01)
def build(ph=0,day=False):
    a2=math.tau*ph
    if day:scene(cam=CAM,look=LOOK,lens=31,sky=('#8898a8','#c8d2d6',1.15),exposure=.05,seed=51)
    else:scene(cam=CAM,look=LOOK,lens=31,sky=('#0a1026','#28325c',.75),exposure=.5,seed=51)
    r=random.Random(9)
    wl=mat('#a49c88','wall',var=.35,scale=.9);low=mat('#7c7868','concrete',var=.45,scale=1.6);cc=mat('#7d7b74','concrete',var=.4,scale=1.4);asp=mat('#3c4046','concrete',rough=.22,var=.45,scale=2.2);st=mat('#8a9498','metal',rough=.38,var=.3)
    box(0,2,-.12,26,20,.12,asp,0)
    # ผนังตึก ประตูม้วนเปิดครึ่ง หน้าต่างชั้นบน
    dx0,dx1=-2.35,.35;PZ=.55
    wall(3.0,-9,9,0,6.4,wl,holes=[(dx0,PZ,dx1,PZ+2.5),(-6.4,2.0,-4.9,3.2),(1.95,3.75,3.2,4.75),(-1.8,3.95,-.4,4.95),(4.6,3.75,5.9,4.75)])
    box(-5.2,2.985,0,7.6,.03,1.0,low,0);box(4.7,2.985,0,8.6,.03,1.0,low,0)
    for x in(-3.05,1.3,6.2):box(x,2.9,0,.34,.24,6.4,mat('#968e7a','wall',var=.3),.02)
    box(0,2.86,3.45,18,.3,.16,mat('#8a836f','concrete',var=.4),.02)
    for i in range(38):x=r.uniform(-7,7);h=r.uniform(.3,1.3);mesh([(x-.05,2.83,3.44),(x+.06,2.83,3.44),(x+r.uniform(-.04,.04),2.975,3.44-h)],[(0,1,2)],mat(r.choice(['#6e6a5a','#7a7462']),'concrete',var=.2))
    # ห้องในประตูม้วน
    box((dx0+dx1)/2,5.6,PZ,4.4,.1,3,mat('#9ab0ac','wall',var=.2),0);box((dx0+dx1)/2,4.4,PZ-.1,4.4,2.8,.1,mat('#6c7a7c','tile',rough=.2),0)
    for x in(dx0-.4,dx1+.4):box(x,4.4,PZ,.1,2.6,3,mat('#8ea4a0','wall',var=.2),0)
    box(-1.0,4.4,PZ+2.62,1.3,.2,.05,mat('#eaf6ff','emit',emit=2 if day else 9),0)
    for i in range(3):box(-2.0+i*.44,5.35,PZ,.42,.34,1.8,mat('#6f8f94','metal',rough=.4,var=.2),.008)
    box(-.3,5.3,PZ+.9,.8,.4,.04,st,.004);[box(-.55+i*.26,5.28,PZ+.94,.22,.3,.05*(3+i%2*2),mat('#eef0ea','fabric',var=.05),.015) for i in range(3)]
    # แผ่นประตูม้วน
    rm=mat('#7c949a','metal',rough=.4,var=.3,scale=2);oz=PZ+1.72
    for i in range(int((PZ+2.5-oz)/.085)+1):cyl((dx0+dx1)/2,2.98,oz+i*.085+.04,.044,dx1-dx0,rm,rot=(0,90,0),seg=12)
    box((dx0+dx1)/2,2.95,oz-.05,dx1-dx0,.07,.07,mat('#c8a030','gloss',rough=.4,var=.3),.01);cyl((dx0+dx1)/2,2.8,PZ+2.68,.19,dx1-dx0+.3,mat('#5e7076','metal',rough=.45,var=.3),rot=(0,90,0),seg=28)
    for x in(dx0-.05,dx1+.05):box(x,2.95,PZ,.1,.14,2.5,mat('#5a666a','metal',var=.3),.008)
    # ยกพื้นท่า ทางลาด ราวกั้น ขอบเหลืองดำ
    box(-1.0,2.2,0,5.2,1.6,PZ,cc,.02)
    for i in range(26):box(-3.5+i*.2,1.39,PZ-.12,.1,.02,.12,mat('#d8a828' if i%2 else '#1c1c1e','gloss',rough=.5,var=.25),0,rot=(0,20,0))
    mesh([(1.6,1.4,PZ),(1.6,3,PZ),(4.3,3,0),(4.3,1.4,0),(1.6,1.4,0),(1.6,3,0)],[(0,3,2,1),(0,4,3),(1,2,5)],cc)
    for k in range(9):box(1.95+k*.26,2.2,PZ-(k*.26+.35)*PZ/2.7-.005,.02,1.4,.012,mat('#5a5852','concrete',var=.1),0)
    ry=mat('#c8a030','metal',rough=.45,var=.35)
    for z in(.5,.9):tube([(1.62,2.94,PZ+z),(4.3,2.94,z)],.022,ry)
    for q in(0,.5,1):x=1.62+q*2.68;tube([(x,2.94,PZ*(1-q)),(x,2.94,PZ*(1-q)+.9)],.022,ry)
    for x in(-3.2,-2.0,-.8,.4):box(x,1.33,.12,.28,.12,.3,mat('#1a1b1e','fabric',var=.2),.03)
    for i in range(3):box(-3.75-i*.0,1.75+0*i,i*.18,.55,.5-(i*.0),.18,cc,.01,None) if False else box(-3.85+i*.18,2.2,0,.2,1.3,.18*(i+1),cc,.01)
    # โต๊ะเหล็กกับสมุดผูกเชือก
    tx,ty=.98,2.45;box(tx,ty,PZ+.72,.86,.56,.04,st,.01);box(tx,ty+.22,PZ+.3,.78,.02,.4,mat('#6f7c80','metal'),0)
    for a in(-.38,.38):
        for b in(-.23,.23):box(tx+a,ty+b,PZ,.04,.04,.72,st,.004)
    for s in(-1,1):box(tx-.1+s*.125,ty-.06,PZ+.765,.24,.32,.016,mat('#efe8d0','wall',var=.05),.004)
    box(tx-.1,ty-.06,PZ+.755,.52,.35,.012,mat('#2c4a3a','fabric',var=.2),.004)
    for i in range(6):box(tx-.225,ty+.05-i*.04,PZ+.782,.18,.006,.002,mat('#3a4468','wall',var=0),0);box(tx+.02,ty+.05-i*.04,PZ+.782,.17*(1 if i<3 else .5),.006,.002,mat('#3a4468','wall',var=0),0)
    tube([(tx+.16,ty-.18,PZ+.775),(tx+.3,ty-.24,PZ+.77),(tx+.42,ty-.2,PZ+.76),(tx+.46,ty-.1,PZ+.6),(tx+.4,ty+.1,PZ+.55)],.007,mat('#d0b888','fabric',var=.2));tube([(tx-.02,ty-.17,PZ+.79),(tx+.13,ty-.11,PZ+.79)],.007,mat('#2a4a9a','gloss'))
    cyl(tx+.33,ty+.1,PZ+.76,.045,.12,mat('#8aa0a0','metal',rough=.3),seg=18,bev=.008)
    # โคมผนังกับแสง
    lx,lz=.98,PZ+2.2
    tube([(lx,2.98,lz+.12),(lx,2.75,lz+.2),(lx,2.55,lz+.12)],.022,mat('#22282c','metal'));cyl(lx,2.52,lz-.02,.2,.14,mat('#2f6a5c','metal',rough=.35),r2=.05,seg=32);ball(lx,2.52,lz-.04,.075,mat('#ffd9a0','emit',emit=.4 if day else 40))
    if not day:
        lamp(lx,2.45,lz-.16,95,'#ffb050',.08)
        for i in range(9):# แมลงเม่า วนครบรอบพอดี
            q=a2*(1 if i%2 else -1)+i*1.9;R=.17+.05*(i%4);ball(lx+math.cos(q)*R,2.42+math.sin(q)*R*.6,lz-.1+math.sin(q*2+i)*.13,.0085,mat('#ffe8b8','emit',emit=3))
    # รถเข็นเหล็กเปล่า ถังแดง กรวย ถังขยะ ท่อน้ำฝน
    a0=grp();box(0,0,.62,1.5,.6,.04,st,.01)
    for sx in(-.62,.62):
        for sy in(-.24,.24):tube([(sx,sy,.62),(sx,sy,.1)],.02,st);cyl(sx,sy,.06,.058,.04,mat('#1c1e22','gloss'),rot=(90,0,0),seg=18)
    tube([(-.75,-.28,.66),(-.88,-.28,.95),(-.88,.28,.95),(-.75,.28,.66)],.02,st);box(.1,0,.66,.6,.44,.1,mat('#e6eae6','fabric',var=.06),.03);endgrp(a0,(-2.55,2.1,PZ),-7)
    for i,(x,y) in enumerate(((-4.75,.6),(-4.35,.25))):cyl(x,y,.03,.15,.5,mat('#e06a2a','gloss',rough=.5,var=.2),r2=.03,seg=22);box(x,y,0,.36,.36,.035,mat('#22242a','gloss'),.01);cyl(x,y,.26,.098,.09,mat('#eeeae0','gloss'),r2=.074,seg=22)
    cyl(-5.6,2.2,0,.34,.92,mat('#3c6a52','gloss',rough=.45,var=.3),r2=.38,seg=28,bev=.02);cyl(-5.6,2.2,.92,.4,.08,mat('#2f5642','gloss',var=.2),seg=28,bev=.03)
    tube([(-3.38,2.86,6),(-3.38,2.86,.25),(-3.38,2.6,.12)],.06,mat('#6c7468','metal',rough=.5,var=.4))
    # หน้าต่างอื่น ลูกกรง ไฟในตึก
    fm=mat('#5c6664','metal',rough=.45)
    for x,z,w,h,on in((-5.65,2.0,1.5,1.2,0),(2.575,3.75,1.25,1.0,1),(-1.1,3.95,1.4,1.0,0),(5.25,3.75,1.3,1.0,0)):
        frame(x,3.0,z,w,h,fm,.06,3,1,.12);box(x,3.35,z,w+.1,.03,h+.1,mat('#ffd8a0' if on else ('#90a8b8' if day else '#18243e'),'emit',emit=(1.1 if on else .5 if day else .35)),0)
        if on:
            for i in range(9):box(x,3.2,z+i*.11,w,.02,.05,mat('#c8b890','wall',var=0),0,rot=(30,0,0))
    # รถตู้
    a0=grp();van();endgrp(a0,(4.15,-.55,0),4)
    # แอ่งน้ำสะท้อนและวงฝนตก
    wt=water_mat('#0a1220' if not day else '#4a5660',.02,.06,3,ph)
    for k,(x,y,rx,ry_) in enumerate(((-1.4,-1.3,1.5,.55),(1.1,-2.6,1.1,.4),(-3.9,-2.2,1.2,.42),(-.2,.55,.9,.25))):
        mesh([(x,y,.004)]+[(x+math.cos(i*math.tau/40)*rx*(1+.35*fbm(math.cos(i*math.tau/40),math.sin(i*math.tau/40),1.4,k)),y+math.sin(i*math.tau/40)*ry_*(1+.35*fbm(math.cos(i*math.tau/40),math.sin(i*math.tau/40),1.4,k+7)),.004) for i in range(40)],[(0,i+1,(i+1)%40+1) for i in range(40)],wt)
        for j in range(5):
            q=(ph+j*.37+k*.21)%1;px_=x+r.uniform(-.55,.55)*rx;py=y+r.uniform(-.5,.5)*ry_;R=.02+.11*q;ring(px_,py,.007,R,.0045*(1-q)+.0008,mat('#a8c0e0' if not day else '#e8f0f4','emit',emit=.28*(1-q)+.01),rot=(0,0,0))
    # ฝนปรอย: เส้นตกวนรอบ
    rm_=mat('#a8bce0' if not day else '#dde6ea','emit',emit=.3 if not day else .16)
    for i in range(330):
        x=r.uniform(-7,7);y=r.uniform(-4.5,2.2);q=(r.random()+ph*r.choice((1,2)))%1;z=5.2*(1-q);L=r.uniform(.2,.42);tube([(x+z*.03,y,z),(x+(z+L)*.03,y,z+L)],.0012 if y<-1 else .0024,rm_)
    # น้ำหยดจากขอบปูน
    for i in range(12):q=(ph+i*.29)%1;x=-3.0+i*.55;ball(x,2.7,3.42-2.86*q*q,.014,mat('#cfe0f4','emit',emit=.9),(1,1,2.2))
    # ต้นไม้ริมซ้ายขวาไหวลม
    cp=('#3a6040','#4c7448','#2c4c34') if day else ('#12241e','#1a3228','#0e1c18')
    for i in range(6):leaves(-7.4+i*.28,1.0+(i%3)*.4,4.1+(i%2)*.55,.85,.65,420,.12,cp,i+2,.05*math.sin(a2+i))
    tube([(-7.6,1.6,0),(-7.3,1.5,2.4),(-6.9,1.4,4.2)],.13,mat('#3a3028','wood',var=.4))
    for i in range(5):leaves(6.6+i*.35,1.7,4.7+(i%2)*.4,.8,.6,380,.12,cp,i+12,.05*math.sin(a2+i*1.3))
    grass(160,(-8,-5.2),(.2,2.8),lambda x,y:0,cp,h=(.1,.3),seed=4,phase=ph,amp=.04)
    if day:
        lamp(-4,-8,9,240,'#e8f0f4',8,'AREA',look=(0,2,1));lamp(-1,4.3,PZ+2.5,60,'#eef6ff',(1.3,.4),'AREA',look=(-1,3.8,0))
    else:
        lamp(-1,4.2,PZ+2.5,130,'#c8e8ff',(1.3,.4),'AREA',look=(-1,2.8,0));lamp(-1,3.3,PZ+1.5,45,'#bfe0ff',(2.4,.6),'AREA',look=(-1.2,-1,0))
        lamp(-7,-6,6,170,'#6a84e0',5,'AREA',look=(0,1,1));lamp(5,-6.5,4,95,'#7890e8',3,'AREA',look=(4,0,1));lamp(2.05,-.55,.9,4,'#ff4030',.1)
LAMPS=[('lamp',(.98,2.52,2.71)),('door',(-1,3,1.4)),('tail',(2.15,-1.35,1.03)),('win',(2.575,3,4.25)),('book',(.88,2.4,1.32))]
if __name__=='__main__':run2('u_dock',build,(0,20,470,364),LAMPS,thr=8,feather=6)
