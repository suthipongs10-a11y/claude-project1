# ช่องหลบรถในอุโมงค์: ผนังอิฐโค้งเปียกน้ำ ช่องโค้งมีโคมมือวางอยู่ เสื้อคลุมพับพาดขอบ น้ำหยด รางยาวเข้าไปในความมืด ปากอุโมงค์เล็กเท่าเหรียญอยู่ไกล ๆ
from u_s30lib import *
import numpy as np
from u_ttun import bat
CAM=(1.10,-3.3,1.45);LOOK=(-.90,1.8,1.12)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=26,sky=('#04060e','#0a1020',.25),exposure=1.45,seed=962);r=random.Random(4);bc=[mat(c,'concrete',rough=.55,var=.45,scale=5) for c in('#7a5444','#6c4a3e','#86604c','#5e443a','#6a5a50')];gp=mat('#2a2422','concrete',rough=.95,var=.3);st=mat('#8a8c88','concrete',rough=.7,var=.4,scale=4);ms=mat('#3e6a3c','fabric',rough=.95,var=.45,scale=8)
    X=-1.95;NY=1.5;NW=.78;NZ=1.35# ผนังซ้าย ช่องกลางที่ y=NY
    niche=lambda y,z,p=0:abs(y-NY)<NW+p and (z<NZ or (y-NY)**2+(z-NZ)**2<(NW+p)**2)
    # ผนังอิฐ โค้งเข้าหาเพดาน
    def pos(s):# s ความยาวตามผนัง → (x,z,มุม)
        if s<1.9:return X,s,0
        a=(s-1.9)/2.05;return -2.05*math.cos(a)+.10,1.9+2.05*math.sin(a),a
    s=0;j=0
    while s<4.6:
        y=-3.6+(j%2)*.15
        while y<9:
            x,z,a=pos(s+.05);w=.30 if y<7 else .62
            if not niche(y+w/2,z,.03):k=box(x-.06,y+w/2,z-.05,.14,w-.018,.096,r.choice(bc),.008,rot=(0,math.degrees(a),0)) if y<9 else None
            y+=w
        s+=.115;j+=1
    V=[]
    for i in range(25):x,z,a=pos(i*.33);V+=[(x-.10,-4,z),(x-.10,60,z)]
    for i in range(9):V[2*i]=(V[2*i][0]-.0,-4,V[2*i][2])
    F=[(2*i,2*i+1,2*i+3,2*i+2) for i in range(24) if i>7];mesh(V,F,gp,True);[box(X-.16,(a+b)/2,0,.05,b-a,2.7,gp,0) for a,b in((-4,NY-NW),(NY+NW,60))];box(X-.16,NY,NZ+NW-.02,.05,2*NW,.7,gp,0)
    # ผนังขวา (เงา)
    V=[]
    for i in range(20):a=math.pi*i/19*.62;V+=[(2.4-(2.4-2.4*math.cos(a))*1.0,-4,1.5+2.5*math.sin(a)),(2.4-(2.4-2.4*math.cos(a)),60,1.5+2.5*math.sin(a))]
    mesh([(2.4,-4,-.7),(2.4,60,-.7)]+V,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(20)],bc[3],True)
    # ช่องหลบรถ ขอบหิน ผนังด้านใน
    n=13
    for i in range(n):a=math.pi*(i+.5)/n;k=grp();box(0,0,NW-.02,.20,.25,.25 if i!=n//2 else .32,mat('#8f8c80','concrete',rough=.6,var=.35,scale=5),.015);e=endgrp(k,(X+.02,NY,NZ),0);e.rotation_euler=(0,math.pi/2-a,math.pi/2)
    [box(X+.02,NY+q*(NW+.11),i*.27,.25,.24,.26,mat('#8f8c80','concrete',rough=.6,var=.35,scale=5),.015) for q in(-1,1) for i in range(5)]
    D=.95;[box(X-.05-D/2,NY+q*(NW+.05),0,D,.10,NZ+.1,bc[1],0) for q in(-1,1)]
    for z in np.arange(0,NZ+NW,.115):
        y=NY-NW-((int(z/.115)%2)*.12)
        while y<NY+NW:(niche(y+.13,z,.08)) and box(X-D-.02,y+.13,z,.08,.245,.098,r.choice(bc),.006);y+=.26
    box(X-D-.09,NY,0,.05,2.2,2.6,gp,0);V=[]
    for i in range(15):a=math.pi*i/14;V+=[(X-.02,NY-(NW+.02)*math.cos(a),NZ+(NW+.02)*math.sin(a)),(X-D,NY-(NW+.02)*math.cos(a),NZ+(NW+.02)*math.sin(a))]
    mesh(V,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(14)],bc[0],True);box(X-D/2,NY,-.02,D+.2,2*NW+.1,.10,st,.02)
    # ป้ายเลขช่อง
    k=grp();box(0,0,0,.26,.02,.26,mat('#e8e4d4','gloss',rough=.35,var=.25),.03);thai('7',0,-.014,.055,.17,'#28405e');endgrp(k,(X+.13,NY,NZ+NW+.42),90)
    # โคมมือ เสื้อคลุมพับพาด
    f=.93+.05*math.sin(a2*2)+.03*math.sin(a2*5);lx,ly=X-.24,NY+.12;dk=mat('#2c3032','metal',rough=.4,var=.3);k=grp();cyl(0,0,0,.105,.05,dk,seg=26,bev=.01);cyl(0,0,.05,.080,.20,mat('#ffb054','emit',emit=1.7*f),seg=26);[tube([(.092*math.cos(i*1.57+.7),.092*math.sin(i*1.57+.7),.03),(.092*math.cos(i*1.57+.7),.092*math.sin(i*1.57+.7),.27)],.007,dk) for i in range(4)];cyl(0,0,.25,.105,.08,dk,r2=.035,seg=26);tube([(.09*math.cos(t),0,.30+.15*math.sin(t)) for t in np.linspace(0,math.pi,12)],.006,dk);endgrp(k,(lx,ly,.08),70);lamp(lx+.16,ly-.10,.36,58*f,'#ffb060',.10);lamp(lx,ly,.62,30*f,'#ffa850',.14)
    ct=mat('#4a6a5a','fabric',rough=.9,var=.22,scale=8);k=grp()
    [box(.02*i,0,.045*i,.46-.03*i,.52-.03*i,.055,ct,.025,rot=(0,0,(-4,3,-2,5)[i])) for i in range(4)];ball(.0,.02,.19,.10,ct,(2.0,2.2,.42));tube([(-.18,-.12,.215),(-.02,-.20,.225),(.16,-.13,.215)],.020,mat('#54786a','fabric'));endgrp(k,(X-.40,NY-.42,.08),14)
    # น้ำเปียก มอส ราง หิน ร่องน้ำ
    for i in range(46):y=r.uniform(-1.5,9);z=r.random()**2*1.1;niche(y,z,.20) or ball(X+.015,y,z,r.uniform(.05,.15),ms,(.16,1.3,.8))
    box(X+.32,12,-.055,.55,34,.06,st,.0);box(X+.72,12,-.115,.26,34,.05,mat('#0a1420','gloss',rough=.03,var=.02),0);ballast(-1.0,2.4,-3,24,-.10,5,820,('#5a5650','#4a4844','#6a645a'));track(.55,-4,50,-.10,mat('#c8d0d8','metal',rough=.12,var=.12),None,.55,0)
    for i in range(6):y=.2+i*1.7;x=X+.72;t=(ph*2+i*.37)%1;z0=2.9 if i%2 else 2.4;xx=-1.35 if i%2 else -1.62
    for i in range(5):t=(ph+i/5)%1;y=.1+i*1.15;ball(X+.72,y,2.9-3.0*t*t if t<.97 else -.06,.016,mat('#ffe0b0','emit',emit=.9),(1,1,2.2))
    for i in range(5):t=(ph+i/5+.02)%1;y=.1+i*1.15;ring(X+.72,y,-.060,.02+.16*t,.0045*(1-t)+.0006,mat('#d8e4f8','emit',emit=.7*(1-t)),rot=(0,0,0))
    # ปลายอุโมงค์ไกล ๆ หมอก ฝุ่นรอบโคม
    ball(-.1,55,1.2,1.0,mat('#8aa8f0','emit',emit=.75),(1,.1,1.1));lamp(.3,24,1.6,330,'#8a9cf0',1.4,'AREA',look=(0,2,.6));lamp(1.3,-3.4,2.3,20,'#8a9cf0',1.0,'AREA',look=(-1,1.5,.8))
    [mist_card(.1+.25*math.sin(a2+i),4.5+i*3.2,.0,4.4,1.5,'#9aa8d8',.16,.45,seed=i,scale=.4) for i in range(5)]
    for i in range(24):u=r.random()*6.28;d=r.uniform(.12,.75);z=(r.uniform(.1,1.6)+ph*.0)+.07*math.sin(a2+i);ball(lx+.35+d*math.cos(u+0)*.6,ly+d*math.sin(u),z,.0055,mat('#ffdca0','emit',emit=1.8*max(.05,math.sin(a2+i*1.9))))
    for i in range(3):u=a2*(1 if i%2 else -1)+i*2.1;ball(lx+.12+.17*math.cos(u),ly-.05+.17*math.sin(u),.48+.07*math.sin(2*u+i),.012,mat('#e8d8b0','fabric',emit=.6),(1.6,.5,1))
LAMPS=[('lamp',(-2.19,1.62,.30)),('far',(-.1,55,1.2)),('num',(-1.82,1.5,2.68))]
if __name__=='__main__':run2('u_tniche',build,(0,0,640,384),LAMPS,thr=6,feather=4)
