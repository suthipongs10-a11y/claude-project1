# วันพิธี: มองจากที่นั่งไปยังเวที ม่านกรมท่า พระจันทร์ทองกลางเวที แท่นพูดในลำแสง แถวบัณฑิตสวมหมวก กระดาษทองโปรย
from u_s16lib import *
CAM=(-.5,-8.3,2.55);LOOK=(.25,2,2.05)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=31,sky=NIGHT,exposure=.35 if day else .45,seed=72);r=random.Random(6)
    wd=mat('#8a5630','wood',rough=.3,var=.3);wd2=mat('#4e2e1c','wood',rough=.4,var=.3);gd=mat('#e0b04a','metal',rough=.22,var=.1);nv=mat('#1c2c66','fabric',rough=.55,var=.18,scale=3);rd=mat('#8a2230','fabric',rough=.5,var=.18,scale=3);dk=mat('#15161b','metal',rough=.4)
    # เวที
    box(0,3.2,0,12,5.6,.95,wd2,.02);planks(-6,6,.4,6,('#9a6238','#8a5630','#a86e42'),.2,z=.955,rough=.14);box(0,.38,.0,12,.06,.94,mat('#6a3c24','wood',rough=.35,var=.25),.01);box(0,.34,.90,12,.12,.08,gd,.02)
    for i in range(14):box(-5.7+i*.88,.34,.14,.06,.03,.66,gd,.006)
    for q in range(4):box(.0,.20-q*.24,0,1.9,.26,.76-q*.19,mat('#8a2e34','fabric',var=.15,scale=6),.02);box(0,.075-q*.24,.72-q*.19,1.92,.02,.03,gd,.004)
    # ม่านหลังกรมท่า ม่านข้างแดงรวบ ระบาย
    curtain(-5.2,5.2,5.6,.95,5.2,nv,17,ph,.13,1);[lamp(x,4.4,1.1,(38 if day else 52),'#6a90ff',(1.6,.2),'AREA',look=(x,5.7,4)) for x in(-3.4,0,3.4)]
    for s in(-1,1):
        for q in range(3):curtain(s*(3.35+q*.75),s*(4.5+q*.75),3.4-q*1.0,.96,4.9,rd,5,ph,.12,q*2+s)
        ring(s*3.9,3.28,2.2,.16,.03,gd)
    box(0,.95,4.55,12,.3,2.4,mat('#5a3020','wood',rough=.4,var=.25),0);valance(-5.4,5.4,.78,4.75,.95,7,rd,gd);box(0,.70,4.75,12,.14,.10,gd,.02)
    # พระจันทร์ทองกับดาว แขวนกลางเวที
    zc=3.05+.02*math.sin(a2);moon_emblem(0,4.7,zc,.85,.95+.12*math.sin(a2));lamp(0,4.2,zc,30,'#ffcf70',.7,'AREA',look=(0,6,zc))
    for i in range(16):
        x=-3.1+i*.413;L=.35+.75*abs(math.sin(i*1.9));tube([(x,4.5,4.9),(x,4.5,4.9-L)],.004,gd);e=1.0+2.4*max(0,math.sin(a2*(1+i%2)+i*1.7));ball(x,4.5,4.88-L,.045,mat('#ffe0a0','emit',emit=e),(1,.4,1))
    # โต๊ะพาน เก้าอี้ประธาน ช่อดอกไม้
    CH=joined(lambda:chair('#c8a04a','#6a3c24'))
    for x in(-2.7,-2.05,2.05,2.7):inst(CH,x,4.0,.955,1.15,0)
    box(-1.55,2.6,.955,1.25,.55,.70,mat('#f0e6cc','fabric',rough=.6,var=.08),.03);box(-1.55,2.32,1.40,1.27,.02,.26,rd,.01)
    for i in range(7):cyl(-1.98+(i%4)*.29,2.48+(i//4)*.17,1.66,.028,.30,mat('#f6f0e0','wall',var=.03),rot=(90,0,20*(i%3-1)),seg=14);ring(-1.98+(i%4)*.29,2.34+(i//4)*.17,1.665,.03,.007,rd)
    for x,w in((-3.6,1.2),(3.6,1.2),(-4.6,.9),(4.6,.9)):flowers(x,.95,.95,w,.62,int(x*3)+20,n=80)
    for x in(-1.35,1.35):flowers(x,.05,.0,.55,1.0,int(x*7)+50,n=70)
    # แท่นพูดในลำแสง ไมค์ บทพูด
    px0=1.35;k=grp();box(0,0,0,.92,.50,1.08,wd,.03);box(0,.02,1.08,1.02,.60,.06,wd2,.02,rot=(12,0,0));box(0,-.262,.10,.74,.02,.84,wd2,.01);moon_emblem(0,-.28,.56,.21,.8);tube([(-.2,.05,1.12),(-.22,.02,1.38),(-.10,.12,1.50)],.011,dk);cyl(-.085,.13,1.49,.026,.08,dk,rot=(-50,0,-30),seg=16);box(.05,.05,1.17,.28,.36,.012,mat('#fff8e6','emit',emit=.7),0,rot=(12,0,0));endgrp(k,(px0,2.0,.955),0)
    lamp(px0-1.2,-2.0,6.2,1500 if not day else 1100,'#fff2d4',.2,'SPOT',look=(px0,2.1,1.5),spot=17)
    ball(px0-.0,2.0,.965,.95,mat('#ffe8b8','emit',emit=.10),(1,.7,.004))
    # แถวบัณฑิต สามแถว ด้านหลังเก้าอี้ หัวโยกเบา ๆ แถวแรกซ้ายสุดว่างหนึ่งที่ มีหมวกวางไว้
    cc=joined(lambda:chair('#9c2f38','#7a4a2c'))
    for j,(y,z,n0,sp) in enumerate(((-1.75,0,10,.66),(-3.35,.12,9,.70),(-5.0,.24,8,.76))):
        for i in range(n0):
            x=(i-(n0-1)/2)*sp+(.18 if j%2 else 0)
            if abs(x)<.28+.03*j and j<2:continue
            o=inst(cc,x,y,z,1.05,math.pi)
            if j==0 and i==3:cap(x,y+.0,z+1.13,-160,(6,10,0),1.1,.012*math.sin(a2));continue
            if j==2 and i in(3,4):continue
            sw=.012*math.sin(a2+i*1.9+j*2.3);g=grp();grad(i*3+j*7+1,sw);endgrp(g,(x,y,z),0,1.03)
    fl=mat('#4a1f26','fabric',var=.2,scale=6);box(0,-3,-.02,14,8,.02,fl,0);box(0,-3.3,.0,14,1.5,.12,fl,0);box(0,-5.5,.0,14,3.0,.24,fl,0);box(0,-3,.004,1.1,6,.012,mat('#a83a40','fabric',var=.15,scale=6),0)
    for s in(-1,1):lamp(s*4.6,-2.6,3.6,(120 if day else 170),'#ffb868' if s>0 else '#7a9cff',.5,'AREA',look=(0,-2.6,.9))
    # ผนังข้าง โคม ลำไฟ
    for s in(-1,1):
        box(s*6.2,-1,0,.2,12,7,mat('#5a3626','wood',rough=.5,var=.25),0)
        for i in range(5):y=-5+i*1.7;box(s*6.05,y,1.2,.10,1.2,3.2,mat('#1f5560' if i%2 else '#8a5432','wood' if i%2==0 else 'fabric',rough=.5,var=.2),.03);f=.92+.08*math.sin(a2+i);box(s*5.92,y+.85,2.6,.09,.16,.34,mat('#ffdc98','emit',emit=5*f),.03);lamp(s*5.7,y+.85,2.8,12,'#ffbe74',.12)
    for i,(x,c) in enumerate(((-3.6,'#ffd8a0'),(-1.4,'#8ab0ff'),(1.4,'#8ab0ff'),(3.6,'#ffd8a0'))):
        cyl(x,.55,5.0,.11,.24,dk,rot=(30,0,0),seg=20);ball(x,.47,4.96,.075,mat(c,'emit',emit=12));w=.5*math.sin(a2+i*1.57);lamp(x,.6,4.9,170,c,.15,'SPOT',look=(x*.7+w,3.6,1.0),spot=34)
    # กระดาษทองโปรยในลำแสง แฟลชกล้อง
    petals(70,ph,(-3.6,3.6),(.4,3.8),1.0,4.6,9,.028,('#ffd870','#f6e6b0','#e8a83a','#fff4d8'))
    fl_=max(0,math.sin(a2*2+.6))**24
    if fl_>.02:ball(-2.9,-1.2,1.35,.06,mat('#ffffff','emit',emit=60*fl_));lamp(-2.9,-1.2,1.4,60*fl_,'#e8f0ff',.1)
    box(-2.9,-1.12,1.28,.13,.05,.09,dk,.01)
    lamp(0,-7.5,5.5,190 if day else 200,'#ffe0c0' if day else '#8aa6ff',2.6,'AREA',look=(0,-1,.6));lamp(0,1.6,4.5,150,'#ffdcA8'.lower(),(6,.5),'AREA',look=(0,3,1))
LAMPS=[('moon',(0,4.7,3.05)),('pod',(1.35,2.0,2.2)),('wl',(-5.9,-.75,2.75)),('sp1',(-3.6,.5,5.0)),('sp4',(3.6,.5,5.0)),('empty',(-.99,-1.75,1.2))]
if __name__=='__main__':run2('u_cerem',build,(20,0,600,330),LAMPS,thr=7,feather=8)
