# ช่องท่อหลังมุมพัก: ท่อใหญ่ลงไปชั้นล่าง ช้อนผูกเชือกเคาะท่อ วาล์วแดง มาตรวัดน้ำ หยดน้ำ ไฟฉายวางพื้น
from u_s17lib import *
CAM=(.0,-2.95,1.32);LOOK=(.02,.9,1.12)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=29,sky=NIGHT,exposure=1.3,seed=185);r=random.Random(4)
    bk=mat('#5e4a40','wall',var=.35,scale=2);st=mat('#93a09f','metal',rough=.30,var=.22);ru=mat('#8a5a3c','metal',rough=.55,var=.4,scale=5);cu=mat('#c07a4a','metal',rough=.25,var=.2);gr=mat('#4a6a60','metal',rough=.4,var=.25);dk=mat('#17191d','gloss',rough=.4,var=.06);X=1.75;Y=.95
    tiles(-2.2,2.2,-4,1.1,.30,('#565a56','#4b4f4c','#60645f'),'#262826',rough=.25,seed=3)
    # ผนังอิฐ
    for j in range(24):
        for i in range(16):x=-1.95+i*.255+(j%2)*.127;c=['#6a4438','#5c3c32','#74503f','#50362e'][(i*7+j*3+(i*j)%5)%4];box(x,Y,j*.118,.245,.06,.108,mat(c,'wall',var=.22,scale=6),.008)
    box(0,Y+.04,0,4.2,.04,2.9,mat('#2c2420','wall'),0);[box(s*(X+.05),-1,0,.1,5,2.9,mat('#4c4a44','wall',var=.25),0) for s in(-1,1)];box(0,-1,2.80,4,5,.08,mat('#241f1c','wall'),0)
    # ท่อหลัก: ลงพื้นผ่านรูมีแสงรอดขึ้นมา สั่นเป็นจังหวะเคาะ
    kn=[0,1,0,0,1,1,0,0][int(ph*8)%8];jx=.004*kn*(1 if int(ph*8)%2 else -1);px=.02+jx;py=Y-.34
    cyl(px,py,0,.125,2.8,st,seg=48);[(cyl(px,py,z,.160,.045,gr,seg=48,bev=.006),[cyl(px+.143*math.cos(i*math.tau/8),py+.143*math.sin(i*math.tau/8),z-.014,.012,.074,st,seg=8) for i in range(8)]) for z in(.62,.668,2.12,2.168)];cyl(px,py,0,.20,.012,mat('#ffb868','emit',emit=1.3+.9*kn),seg=48);ring(px,py,.012,.205,.018,ru,rot=(0,0,0));lamp(px,py-.24,.10,3+4*kn,'#ffb060',.12);lamp(px+.24,py,.10,2+3*kn,'#ffb060',.12)
    # วงคลื่นเสียงจางรอบท่อ
    for i in range(0):q=(ph*2+i/3)%1;ring(px,py,1.18-.0,.14+.16*q,.0030*(1-q)+.0006,mat('#8fe8d0','emit',emit=round(1.5*(1-q)**2+.01,2)),rot=(0,0,0))
    # ช้อนผูกเชือก แกว่งแตะท่อ
    an=-(24 if not kn else 5);sx=px+.30;sz=1.52;L=.36;t=math.radians(an+8);ex=sx-math.sin(-t)*L if False else sx-.10-.05*kn;tube([(sx,py-.10,1.96),(sx-.01,py-.10,1.72),(ex+.055,py-.10,1.36)],.0045,mat('#d8c8a0','fabric'));tube([(ex+.055,py-.10,1.36),(ex+.03,py-.10,1.22),(ex+.008,py-.10,1.14)],.0075,st);ball(ex-.004,py-.10,1.10,.032,st,(.85,.45,1.4));cyl(sx,py-.10,1.965,.008,.10,ru,rot=(90,0,0),seg=10)
    # ท่อเล็ก ข้องอ วาล์วแดง มาตรวัด
    def el(P,R,m):tube(P,R,m);[ball(*p,R*1.18,m) for p in P[1:-1]]
    el([(-1.28,Y-.12,0),(-1.28,Y-.12,1.72),(-.55,Y-.12,1.72),(-.55,Y-.12,2.8)],.048,cu);el([(-1.05,Y-.14,0),(-1.05,Y-.14,1.30),(-.30,Y-.14,1.30),(-.30,Y-.14,2.8)],.036,ru);el([(1.75,Y-.14,2.30),(.70,Y-.14,2.30),(.70,Y-.14,.92),(1.20,Y-.14,.92),(1.20,Y-.14,0)],.050,gr);el([(1.75,Y-.10,1.62),(.98,Y-.10,1.62),(.98,Y-.10,2.8)],.030,cu)
    [box(x,Y-.05,z,.13,.10,.03,st,.006) for x,z in((-1.28,.5),(-1.28,1.3),(-.55,2.2),(.70,1.5),(1.20,.4),(.98,2.45))]
    k=grp();ring(0,0,0,.105,.013,mat('#c8382c','gloss',rough=.35,var=.15));[tube([(0,0,0),(.10*math.cos(i*math.tau/5),0,.10*math.sin(i*math.tau/5))],.008,mat('#c8382c','gloss',rough=.35)) for i in range(5)];cyl(0,.05,0,.018,.12,st,rot=(90,0,0),seg=16);endgrp(k,(.70,Y-.30,1.18))
    mx=-.68;cyl(mx,Y-.20,1.30,.105,.09,mat('#d8ae54','metal',rough=.25),rot=(90,0,0),seg=36);cyl(mx,Y-.25,1.30,.092,.012,mat('#eee8d8','wall',var=.03),rot=(90,0,0),seg=36);[box(mx+.072*math.sin(i*.5-2.5),Y-.260,1.30+.072*math.cos(i*.5-2.5)-.006,.006,.003,.014,dk,0) for i in range(11)];nd=-.6+.22*math.sin(a2*2)+.3*kn;tube([(mx,Y-.264,1.30),(mx+.07*math.sin(nd),Y-.264,1.30+.07*math.cos(nd))],.0035,mat('#c83a2e','gloss'));ball(mx,Y-.264,1.30,.009,dk)
    # หยดน้ำจากข้อต่อ แอ่งเล็ก
    q=(ph*2)%1;ball(1.20,Y-.21,.86-q*q*.84,.011,mat('#c8e4f4','gloss',rough=.05),(1,1,1.6));k2=ph*2%1;cyl(1.20,Y-.36,.001,.20,.004,mat('#1a2a30','gloss',rough=.03,var=0),seg=40);ring(1.20,Y-.34,.007,.03+.14*k2,.003*(1-k2)+.0005,mat('#a8c8e0','emit',emit=round(.5*(1-k2),2)),rot=(0,0,0));[ball(1.20+.02*math.sin(i),Y-.18,.87,.012,mat('#c8e4f4','gloss',rough=.05)) for i in range(1)]
    # หลังตู้น้ำ: ขอบตู้แดง สายไฟ ไม้ถูพื้น ถังสีฟ้า ผ้าขี้ริ้ว ไฟฉายวางพื้น
    box(-1.72,-.35,0,.42,.62,2.05,mat('#a83438','gloss',rough=.35,var=.08),.03);box(-1.50,-.62,.62,.02,.05,1.2,mat('#ffe8c4','emit',emit=1.2),0);tube([(-1.5,-.1,.3),(-1.2,.2,.02),(-.8,.35,.02),(-.62,.7,.3),(-.62,.86,.62)],.011,dk);box(-.62,Y-.04,.60,.12,.05,.12,mat('#e0dccc','gloss'),.01)
    cyl(1.45,-.10,0,.15,.30,mat('#3a7fae','gloss',rough=.35,var=.08),r2=.19,seg=36);tube([(1.27,-.10,.30),(1.32,-.16,.46),(1.45,-.18,.52),(1.58,-.16,.46),(1.63,-.10,.30)],.006,st);tube([(1.42,-.05,.12),(1.62,.62,1.95)],.015,mat('#c89a5a','wood',rough=.4));[tube([(1.42,-.05,.24),(1.42+.12*math.cos(i*.7),-.05+.12*math.sin(i*.7),.31),(1.42+.19*math.cos(i*.7),-.05+.19*math.sin(i*.7),.20)],.012,mat(['#d8d0bc','#c8beA8'][i%2],'fabric')) for i in range(9)];cloth(.99,Y-.17,2.30-.06,.30,.42,mat('#d8a85a','fabric',var=.2),ph,.03,3,1)
    k=grp();cyl(0,0,.030,.028,.17,mat('#d8a030','gloss',rough=.35),rot=(0,90,0),seg=22);cyl(.10,0,.030,.038,.05,dk,rot=(0,90,0),seg=22);cyl(.128,0,.030,.030,.006,mat('#fff4d8','emit',emit=26),rot=(0,90,0),seg=22);endgrp(k,(-.72,-.35,0),52);lamp(-.62,-.24,.06,46,'#ffeac0',.03,'SPOT',look=(px+.02,py,1.15),spot=52)
    # ตู้เล็กบนผนัง ใยแมงมุม แมงมุมลงมา
    box(1.45,Y-.06,1.18,.30,.10,.30,mat('#7a8480','metal',rough=.45,var=.2),.01);box(1.45,Y-.115,1.30,.07,.01,.025,dk,0);z=2.35+.10*math.sin(a2);tube([(.42,Y-.3,2.8),(.42,Y-.3,z)],.0012,mat('#c8d0d8','emit',emit=.25));ball(.42,Y-.3,z,.013,dk);[tube([(.42,Y-.3,z),(.42+.032*math.cos(i*.8),Y-.3,z+.014*math.sin(i*.8)+.008)],.0016,dk) for i in range(8)]
    for i in range(3):q=(ph+i/3)%1;mist_card(-.3+i*.45,Y-.6,.30+.35*q,1.0,.45,'#ffd8a8',.20*math.sin(q*math.pi)+.03,.45,seed=i,scale=.8,side=True)
    lamp(-1.35,-.7,1.3,15,'#ffe0b8',(.1,1.0),'AREA',look=(.1,.6,1.1));lamp(1.5,-1.7,2.2,20,'#6fa0ff',.9,'AREA',look=(.6,.8,1.2));lamp(-.2,-2,2.5,12,'#ffb878',.9,'AREA',look=(0,.8,1.4))
LAMPS=[('hole',(.02,.61,.03)),('torch',(-.63,-.23,.05)),('vend',(-1.5,-.6,1.2))]
if __name__=='__main__':run2('u_pipe',build,(0,0,640,384),LAMPS,thr=6,feather=4)
