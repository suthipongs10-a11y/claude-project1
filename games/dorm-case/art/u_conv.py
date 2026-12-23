# หอประชุมจากบนเวที: เก้าอี้กำมะหยี่ไล่ขึ้น ที่นั่งแรกมีครุยกับหมวก ลำไฟส่องลงดวงเดียว ไฟทางเดิน ชั้นลอย
from u_s16lib import *
CAM=(.55,-3.7,2.75);LOOK=(-.45,2.6,.88)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=27,sky=DAY if day else NIGHT,exposure=.25 if day else .55,seed=71);r=random.Random(4)
    wd=mat('#7a4a2c','wood',rough=.35,var=.3);wd2=mat('#4e2e1c','wood',rough=.4,var=.3);gd=mat('#d8a84a','metal',rough=.25,var=.1);dk=mat('#17161a','metal',rough=.4);X=6.4
    # พื้นเวทีด้านหน้า ขอบทอง
    planks(-6,6,-7,-1.75,('#7a4e30','#6c442a','#86583a'),.17,z=.66,rough=.16);box(0,-1.02,.60,12,1.30,.072,mat('#6c442a','wood',rough=.16,var=.3),.004);box(0,-.33,0,12,.05,.64,wd2,.01);box(0,-.36,.60,12,.12,.08,gd,.015)
    for i in range(13):box(-5.4+i*.9,-.30,.08,.05,.03,.46,gd,.005)
    # พื้นหอประชุมไล่ระดับ เก้าอี้
    fl=mat('#4a1f26','fabric',var=.2,scale=6);ai=mat('#8a2e34','fabric',var=.15,scale=6);C=joined(lambda:chair('#9c2f38','#7a4a2c'));N=11;dy=.92;dz=.15
    for i in range(N):
        y=.9+i*dy;z=i*dz;box(0,y,z-.6,14,dy+.02,.6,fl,0);box(0,y-dy/2+.02,z-.02,1.25,.04,.03,gd,0)
        box(0,y,z,1.2,dy,.012,ai,0)
        for s in(-1,1):
            f=.85+.15*math.sin(a2+i);ball(s*.63,y-dy/2+.12,z+.07,.026,mat('#ffcf80','emit',emit=(5 if day else 17)*f),(1.6,1,.6))
            if not day and i%2==0:lamp(s*.60,y-dy/2+.10,z+.12,1.6*f,'#ffb860',.08)
            for q in range(9):inst(C,s*(.98+q*.60),y+.02,z,1,s*q*.022)
    # ที่นั่งแรก: ครุยพาดพนัก หมวกวางบนยอด การ์ดบนเบาะ
    sx,sy=-.98,.92;k=.5+.5*math.sin(a2)
    gown(sx,sy+.20,1.02,1.0,rz=0,sway=.02*math.sin(a2),seed=2,hang=False);cap(sx,sy+.12,1.22,24,(16,-9,0),1.05,.012*math.sin(a2));box(sx+.02,sy-.10,.515,.17,.11,.006,mat('#f6eccc','wall',var=.04),.001,rot=(3,0,-12))
    box(sx+.02,sy-.12,.523,.10,.007,.002,mat('#2a3a66','wall',var=0),0,rot=(0,0,-12))
    if day:lamp(sx,-1.0,4.9,520,'#fff0d0',.12,'SPOT',look=(sx,sy+.12,.75),spot=19)
    else:lamp(sx,-1.0,4.9,1500,'#fff0cc',.12,'SPOT',look=(sx,sy+.12,.75),spot=18);ball(sx,sy-.05,.004,.62,mat('#ffe8b8','emit',emit=.12),(1,1,.004));lamp(sx,.2,1.8,7,'#ffe0b0',.3)
    # ผนังข้าง แผ่นไม้ซับเสียงกับแผ่นสีน้ำทะเล โคมติดผนัง
    for s in(-1,1):
        box(s*X,5,0,.2,14,7,mat('#5a3626','wood',rough=.5,var=.25),0)
        for i in range(6):
            y=.4+i*1.85;box(s*(X-.14),y,1.1,.10,1.35,3.4,mat('#1f5560' if i%2 else '#8a5432','wood' if i%2==0 else 'fabric',rough=.5,var=.2),.03,rot=(0,0,s*9));[box(s*(X-.22),y-.5+q*.25,1.15,.04,.05,3.3,wd2,.008) for q in range(5) if i%2==0]
            z=2.35+i*.12;box(s*(X-.32),y+.92,z,.10,.12,.44,gd,.02);f=.92+.08*math.sin(a2+i*1.7);box(s*(X-.38),y+.92,z+.05,.09,.16,.34,mat('#ffdc98','emit',emit=(3 if day else 6)*f),.03)
            lamp(s*(X-.6),y+.92,z+.2,(26 if day else 13)*f,'#ffbe74',.12)
    # ผนังหลัง ห้องคุมไฟ ป้ายทางออก ชั้นลอย
    yb=.9+N*dy+.5;zb=(N-1)*dz;box(0,yb,0,14,.2,8,mat('#4a2c20','wood',rough=.5,var=.25),0)
    for s in(-1,1):box(s*2.1,yb-.12,zb,1.5,.06,2.15,wd,.02);[box(s*2.1+q*.38,yb-.16,zb+.05,.70,.04,2.05,mat('#6a2a2e','fabric',var=.2),.02) for q in(-1,1)];exitsign(s*2.1,yb-.2,zb+2.28,1.1,s);lamp(s*2.1,yb-.5,zb+2.2,3,'#50ffb0',.2)
    bz=zb+2.75;by=yb-1.7;box(0,by+.8,bz-.12,13,1.8,.14,wd2,.02);vs=[]
    for i in range(27):
        x=-6.2+i*.477;yy=by-.35*math.cos(x/6.2*1.5);box(x,yy,bz,.44,.07,.56,mat('#8a5432','wood',rough=.35,var=.25),.02);box(x,yy-.04,bz+.40,.46,.05,.05,gd,.01)
        if i%4==2:ball(x,yy-.10,bz+.20,.055,mat('#ffdc98','emit',emit=5 if day else 11));lamp(x,yy-.25,bz+.2,3,'#ffbe74',.1)
    for i in range(18):inst(C,-5.6+i*.66,by+.65,bz,1,0)
    box(0,yb-.15,bz+1.0,1.9,.1,.72,mat('#10141c','gloss',rough=.06),.02);[box(-.6+i*.24,yb-.22,bz+1.08+.05*(i%2),.10,.02,.05,mat(['#58f08a','#ffc040','#ff5a4a','#6ab0ff'][i%4],'emit',emit=2+2*max(0,math.sin(a2*2+i*1.3))),0) for i in range(6)]
    lamp(0,yb-.6,bz+1.3,10,'#8ab0ff',.5,'AREA',look=(0,0,1))
    # ฝ้าโค้งกับโคมวงแหวน
    for i in range(5):y=.6+i*2.3;box(0,y,5.6+i*.18,13,1.7,.12,mat('#6e452c','wood',rough=.4,var=.2),.03,rot=(-7,0,0))
    for y,z,R in((3.2,4.55,1.15),(7.0,4.85,1.0)):
        ring(0,y,z,R,.05,gd,rot=(0,0,0));ring(0,y,z-.05,R,.028,mat('#ffe6b0','emit',emit=7 if day else 5),rot=(0,0,0));[tube([(math.cos(q*math.tau/4+.4)*R,y+math.sin(q*math.tau/4+.4)*R,z),(0,y,6.2)],.006,dk) for q in range(4)];lamp(0,y,z-.2,150 if day else 46,'#ffd49a',(R*1.6,R*1.6),'AREA',look=(0,y,0))
    # แท่นพูดเงาเข้มขอบขวา ไมค์คอห่าน ไฟแดงเล็ก
    k=grp();box(0,0,0,.95,.55,1.05,wd2,.03);box(0,-.02,1.05,1.05,.62,.06,wd,.02,rot=(-14,0,0));[box(0,-.29,.12+q*.29,.8,.02,.24,wd,.01) for q in range(3)];moon_emblem(0,.29,.62,.18,1.2);tube([(.22,.10,1.12),(.24,.12,1.35),(.18,.0,1.50),(.10,-.10,1.52)],.011,dk);cyl(.085,-.115,1.50,.026,.08,dk,rot=(60,0,-40),seg=16);ball(.23,.10,1.16,.012,mat('#ff3a2a','emit',emit=3+4*k_(a2)));endgrp(k,(2.15,-1.2,.68),-8)
    box(2.05,-1.30,1.85,.26,.34,.012,mat('#f4ecd8','wall',var=.04),0,rot=(-14,0,-8));[box(2.05,-1.21-q*.035,1.878-q*.009,.18,.006,.002,mat('#5a5a6a','wall',var=0),0,rot=(-14,0,-8)) for q in range(5)]
    # ช่อดอกไม้ขอบเวที
    for i,x in enumerate((-3.3,-2.4,3.3)):flowers(x,-.75,.66,.85,.55,i+3)
    lamp(0,-5.2,4.2,130 if day else 60,'#ffe4c4' if day else '#7f98f0',2.6,'AREA',look=(0,1.5,.3));lamp(-4,-2,5,120 if day else 45,'#ffcf9a' if day else '#5a80e8',1.5,'AREA',look=(-1,4,.5))
def k_(a):return .5+.5*math.sin(a*2)
LAMPS=[('seat',(-.98,.92,1.1)),('wl',(-6.0,3.2,2.6)),('wr',(6.0,3.2,2.6)),('ringA',(0,3.2,4.5)),('exitl',(-2.1,11.3,3.9)),('exitr',(2.1,11.3,3.9)),('aisle',(.63,1.5,.2)),('mic',(2.45,-1.25,2.3)),('booth',(0,11.3,5.4))]
if __name__=='__main__':run2('u_conv',build,(20,0,600,300),LAMPS,thr=7,feather=8)
