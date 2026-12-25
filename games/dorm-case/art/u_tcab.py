# ห้องเครื่องหัวรถจักร: กระจกหน้าสองบาน รางวิ่งเข้าหาในแสงไฟหน้า หมอนรางเลื่อน ต้นไม้สองข้าง เกจเข็มสั่น คันบังคับ ที่ปัดน้ำฝน ตู้บันทึกความเร็ว
from u_s30lib import *
CAM=(.0,-1.75,2.02);LOOK=(.0,6.0,1.16)
def gauge(x,y,z,R,a,c='#f4ecd4',red=0):
    k=grp();cyl(0,0,0,R*1.12,.05,mat('#c89a4a','metal',rough=.22),rot=(90,0,0),seg=36,bev=.006);cyl(0,-.026,0,R,.006,mat(c,'emit',emit=1.1),rot=(90,0,0),seg=36);[box(R*.82*math.sin(math.radians(t)),-.031,R*.82*math.cos(math.radians(t))-.5*R*.16,.006,.003,R*.16,mat('#2a2018' if t<90 or not red else '#d8281c','wall',var=0),0,rot=(0,t,0)) for t in range(-130,131,26)];t=math.radians(a);tube([(-.2*R*math.sin(t),-.036,-.2*R*math.cos(t)),(.76*R*math.sin(t),-.036,.76*R*math.cos(t))],.0055,mat('#c8281c','gloss'));ball(0,-.036,0,.012,mat('#1a1a1c','gloss'));return endgrp(k,(x,y,z))
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=22,sky=('#7ab0e0','#f8dcb8',1.0) if day else ('#050a1c','#17254a',.55),exposure=.25 if day else 1.35,seed=935);r=random.Random(6);gn=mat('#4a6a5c','metal',rough=.5,var=.2);dk=mat('#17191c','gloss',rough=.4,var=.1);st=mat('#b0b6b8','metal',rough=.22,var=.15);br=mat('#c89a4a','metal',rough=.22,var=.12);wd=mat('#6a4028','wood',rough=.3,var=.25)
    # ข้างนอก: ราง หมอน หินโรยทาง ต้นไม้ เสาโทรเลข วิ่งเข้าหา
    zg=-.55;box(0,45,zg-.12,120,100,.1,mat('#7a8a50' if day else '#141e22','fabric',var=.35,scale=.5),0);box(0,45,zg-.06,3.6,100,.07,mat('#8a8276' if day else '#4a4640','concrete',rough=.95,var=.5,scale=9),0);track(0,1.0,70,zg,mat('#c8d0d8','metal',rough=.14,var=.1),None,.60,(ph*4)%1);hills(day,-1)
    C=('#4a7a48','#5c8c50','#3a6640') if day else ('#2c4a34','#38583c','#203826');T=[bush(1.1+.2*i,1.0+.2*i,700,.14,i+3,C,6,.5) for i in range(3)];sp=4.2;off=-(ph)%1*sp
    for j in range(16):
        for q in(-1,1):y=2.5+j*sp+off;k=(j*0+(q>0));inst(T[k],q*(5.4+.5*k),y,zg,1.55+.25*k,q*50);inst(T[2],q*8.4,y+2.0,zg,2.4,q*20+90)
    tk=mat('#5a4a3a','wood',var=.3)
    for j in range(5):y=3+j*sp*3-ph*sp*3+ (0);[(cyl(-3.0,y,zg,.07,5.2,tk,seg=10),box(-3.0,y,zg+4.6,1.1,.08,.08,tk,0))] if y>1.6 else None
    [tube([(-3.0+q*.45,1,zg+4.72),(-3.0+q*.45,70,zg+4.72)],.010,dk) for q in(-1,1)]
    if day:lamp(-9,14,8,3.6,'#ffe0b0',0,'SUN',look=(0,6,0))
    else:lamp(0,1.1,1.3,5200,'#fff0cc',.12,'SPOT',look=(0,16,-.5),spot=44);lamp(0,1.4,1.0,1100,'#ffe8c0',.2,'SPOT',look=(0,6,-.6),spot=70);[mist_card(0,8+i*5,.6+.3*i,9+3*i,2.4,'#c8d4f0',.10,.8,seed=i+ph*0,scale=.3) for i in range(3)]
    if not day:
        for i in range(26):t=(r.random()+ph)%1;y=11*(1-t)+1.3;x=r.uniform(-1.7,1.7)*(1+.6*t);z=r.uniform(.3,1.9)+.25*math.sin(a2+i);ball(x,y,z,.010,mat('#fff4d0','emit',emit=2.2))
    # ผนังหน้า กระจกสองบาน
    wall(.95,-1.75,1.75,0,2.9,gn,[(-1.42,1.27,-.10,2.34),(.10,1.27,1.42,2.34)],.10);[frame(q*.76,.92,1.27,1.32,1.07,mat('#2c3a34','metal',rough=.5,var=.2),.05,1,1,.06) for q in(-1,1)];[box(q*1.72,-.5,0,.08,3.0,2.9,gn,0) for q in(-1,1)];box(0,-.5,2.72,3.5,3.0,.06,mat('#8a8a78','metal',rough=.5,var=.2),0)
    [ball(-1.6+i*.2,.93,z,.014,st) for i in range(17) for z in(1.18,2.46)]
    for q in(-1,1):a=math.radians(18*math.sin(a2)+q*8);x=q*.77;tube([(x,.98,2.34),(x+.72*math.sin(a),.98,2.34-.72*math.cos(a))],.010,dk)
    # แท่นควบคุม
    box(0,.62,0,3.4,.55,1.02,mat('#3a5248','metal',rough=.45,var=.2),.03);mesh([(-1.7,.33,1.02),(1.7,.33,1.02),(1.7,.90,1.27),(-1.7,.90,1.27)],[(0,1,2,3)],mat('#2e443c','metal',rough=.45,var=.18));k=grp()
    for x,R,a,rd in((-1.02,.115,-40,0),(-.70,.085,20,0),(-.02,.135,48,1),(.36,.085,-15,0),(.62,.085,70,1)):gauge(x,.60,1.31,R,a+7*math.sin(a2*2+x*5),red=rd)
    box(1.12,.58,1.12,.42,.26,.34,dk,.02);box(1.12,.445,1.20,.32,.01,.19,mat('#f0e8cc','emit',emit=.7),0);[box(.99+((i*.052+ph*.052*2)%.30),.438,1.20,.003,.002,.19,mat('#a8b8a8','wall',var=0),0) for i in range(6)];tube([(.98+i*.02,.436,1.29+.045*math.sin(i*1.1)+.012*math.sin(a2+i)) for i in range(14)],.0035,mat('#2a3a8a','emit',emit=.2));[cyl(1.12+q*.16,.44,1.41,.022,.03,br,rot=(90,0,0),seg=18) for q in(-1,1)]
    # คันบังคับ ปุ่มไฟ
    for x,a,c in((-.38,-18,'#c8302a'),(.18,12,'#1c1c20')):k=grp();cyl(0,0,0,.075,.04,br,seg=26);tube([(0,0,.02),(0,-.02,.24)],.014,st);ball(0,-.02,.27,.036,mat(c,'gloss',rough=.15));e=endgrp(k,(x,.48,1.10));e.rotation_euler=(math.radians(-10),math.radians(a+1.5*math.sin(a2*3)),0)
    for i,(c) in enumerate(('#ff5040','#ffb840','#40e080','#40e080','#ffb840')):on=(i*3+int(ph*8))%8<6 if i in(1,4) else i!=0;ball(-1.45+i*.0+(i%2)*.10,.60-(i//2)*.0,1.22+(i//2)*.09,.022,mat(c,'emit',emit=2.6 if on else .12))
    # แตรเชือก ไฟเพดาน กล่องเครื่องมือ
    s=.13*math.sin(a2);tube([(1.30,.1,2.72),(1.30+.42*math.sin(s),.1,2.72-.42*math.cos(s))],.007,mat('#c8b080','fabric'));k=grp();box(0,0,-.09,.10,.02,.022,wd,.008);endgrp(k,(1.30+.42*math.sin(s),.1,2.72-.36*math.cos(s)));cyl(-.9,-.2,2.66,.09,.05,st,seg=24);ball(-.9,-.2,2.64,.055,mat('#ffb868','emit',emit=7));lamp(-.9,-.3,2.45,40 if not day else 10,'#ffb468',.12);lamp(0,.25,1.62,5,'#ffd8a0',.3);lamp(.6,-1.5,2.3,16 if not day else 60,'#9ab0f0' if not day else '#ffe8d0',.9,'AREA',look=(0,1,1.1))
LAMPS=[('hl',(0,9,-.4)),('g0',(-.02,.58,1.31)),('tape',(1.12,.44,1.3)),('cl',(-.9,-.2,2.6)),('r',(-1.45,.60,1.22))]
if __name__=='__main__':run2('u_tcab',build,(0,0,640,384),LAMPS,thr=6,feather=4)
