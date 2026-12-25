# ประตูท้ายขบวน: ชานเหล็ก โซ่กั้นแกว่ง รางวิ่งหนีไปในความมืด ไฟท้ายแดงสองดวง ต้นไม้สองข้าง ใบไม้ปลิว
from u_s30lib import *
CAM=(.0,-2.2,1.62);LOOK=(.0,8.0,.72)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=24,sky=('#6aa6e0','#fbe0b8',1.0) if day else ('#070d22','#2a3868',.9),exposure=.35 if day else 1.55,seed=939);r=random.Random(12);wd=mat('#6a4028','wood',rough=.35,var=.28);cr=mat('#b8ac8c','gloss',rough=.45,var=.16);st=mat('#a8b0b2','metal',rough=.3,var=.25);dk=mat('#1a1c20','metal',rough=.5,var=.2);zg=-1.05
    box(0,60,zg-.12,140,130,.1,mat('#7a8a50' if day else '#1a2630','fabric',var=.35,scale=.5),0);box(0,60,zg-.06,3.6,124,.07,mat('#8a8276' if day else '#4a4844','concrete',rough=.95,var=.5,scale=9),0);track(0,1.2,90,zg,mat('#d0d8e4','metal',rough=.12,var=.1),None,.60,1-(ph*4)%1 if ph else 0);hills(day,-1.5);day or stars(80,95,16,52,80,5)
    C=('#4a7a48','#5c8c50','#3a6640') if day else ('#1a3040','#22394c','#142636');T=[bush(1.1+.2*i,1.0+.2*i,700,.14,i+3,C,6,.5) for i in range(3)];sp=4.2;off=ph*sp
    for j in range(18):
        for q in(-1,1):y=1.0+j*sp+off;k=int(q>0);inst(T[k],q*(4.2+.5*k),y,zg,1.6+.3*k,q*50);inst(T[2],q*7.6,y+2,zg,2.5,q*20+90)
    tk=mat('#5a4a3a','wood',var=.3)
    for j in range(5):y=2+j*sp*3+ph*sp*3;cyl(3.3,y,zg,.07,5.4,tk,seg=10);box(3.3,y,zg+4.8,1.1,.08,.08,tk,0)
    [tube([(3.3+q*.45,1,zg+4.92),(3.3+q*.45,90,zg+4.92)],.010,dk) for q in(-1,1)]
    # กรอบประตูท้าย ผนังสองข้าง ชานเหล็ก
    [(box(q*1.32,.05,0,1.42,.08,2.24,cr,0),box(q*1.32,.0,0,1.40,.06,.95,wd,0),box(q*.66,.0,0,.09,.14,2.2,wd,.012),box(q*1.95,-1.2,0,.06,2.5,2.8,cr,0)) for q in(-1,1)];box(0,.0,2.16,1.42,.14,.10,wd,.012);box(0,.05,2.24,4,.08,.6,cr,0);box(0,-1.2,2.74,4,2.6,.05,cr,0);planks(-1.95,1.95,-3.4,-1.2,('#5a4030','#4e3626','#644834'),.14,2)
    box(0,.62,-.10,2.5,1.05,.07,dk,.01);[box(-1.15+i*.13,.62,-.028,.03,1.02,.012,st,0) for i in range(19)];[tube([(q*1.18,1.10,-.05),(q*1.18,1.10,.98),(q*.62,1.10,.98),(q*.62,1.10,-.05)],.022,st) for q in(-1,1)];[tube([(q*x,1.10,0),(q*x,1.10,.98)],.012,st) for q in(-1,1) for x in(.80,1.0)]
    for z in(.93,.52):links([(-.62+1.24*i/14,1.10+.05*math.sin(a2)*math.sin(math.pi*i/14),z-.13*math.sin(math.pi*i/14)-.014*math.sin(a2*2+i*.8)*math.sin(math.pi*i/14)) for i in range(15)],.022,.0055,st)
    # ไฟท้าย ป้ายไฟ โคมในทางเดิน บานประตูเปิดพับ
    for q in(-1,1):cyl(q*.62,1.10,1.06,.060,.08,dk,rot=(90,0,0),seg=26);cyl(q*.62,1.065,1.06,.048,.02,mat('#ff3a2a','emit',emit=1.0),rot=(90,0,0),seg=26);lamp(q*.62,1.45,1.05,26*(.93+.07*math.sin(a2*2+q)),'#ff4030',.10)
    d=4*math.sin(a2);k=grp();box(.36,0,.03,.72,.045,2.08,mat('#7a4a30','wood',rough=.3,var=.25),.01);box(.36,-.03,1.05,.46,.02,.78,mat('#2a3e5e' if not day else '#a8c4e0','gloss',rough=.06),0);[box(.36+q*.25,-.035,1.02,.03,.03,.84,st,.004) for q in(-1,1)];ball(.64,-.05,.98,.030,mat('#d0a448','metal'));endgrp(k,(.70,-.05,0),-74+d)
    hanging(-.0,-.9,2.74,.12,16 if not day else 7,'#ffc478',.10*math.sin(a2),None,.05,16);lamp(0,-2.1,2.2,9,'#ffd0a0',.7,'AREA',look=(0,1,1.0))
    k=grp();cyl(0,0,0,.10,.42,mat('#c8302a','gloss',rough=.25,var=.1),seg=28,bev=.02);cyl(0,0,.42,.03,.08,dk,seg=14);tube([(0,-.03,.48),(.12,-.05,.44),(.13,-.06,.22)],.012,dk);endgrp(k,(-1.05,-.20,.02));lbag(-1.45,-.65,.0,40,.7,0,'#4a5a3a') if 0 else None
    if not day:lamp(0,1.4,2.6,240,'#a8b8f0',.6,'AREA',look=(0,14,-1));lamp(0,20,16,2600,'#8a9cf0',8,'AREA',look=(0,14,-1))
    else:lamp(-9,-4,9,3.6,'#ffe0b0',0,'SUN',look=(0,6,0));lamp(0,-2.1,2.0,30,'#ffe8d0',.9,'AREA',look=(0,1,1))
    lf=mat('#8a7a3a' if day else '#6a7a5a','fabric',var=.2,emit=.12)
    for i in range(16):t=(r.random()+ph)%1;y=1.6+13*t;x=r.uniform(-1.6,1.6)*(1+t);z=zg+.2+r.uniform(0,2.2)*math.sin(math.pi*t)**.6+.12*math.sin(a2+i);box(x,y,z,.07,.004,.045,lf,0,rot=(r.uniform(0,360)+360*ph,30,40*i))
    [mist_card(.3*math.sin(a2+i),9+i*5,.2,10+3*i,2.2,'#a8b8e4' if not day else '#fff0d8',.13,.6 if not day else .9,seed=i,scale=.3) for i in range(3)]
LAMPS=[('rl',(-1.02,1.1,1.12)),('rr',(1.02,1.1,1.12)),('bulb',(0,-.9,2.55)),('ch',(0,1.1,.8)),('van',(0,60,0))]
if __name__=='__main__':run2('u_tgap',build,(0,0,640,384),LAMPS,thr=6,feather=4)
