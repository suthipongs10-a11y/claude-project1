# โรงเรียนบ้านดอนเดือน: ห้องเรียนไม้ กระดานดำ โต๊ะนักเรียน นาฬิกา · วันนี้เป็นซากในโคลน (u_dsch48 = คืนปี 2548 ใช้เป็นที่แจกแบบรับเงิน)
from u_s21lib import *
CAM=(.25,-4.3,1.72);LOOK=(-.05,1.5,1.12)
def desk(x,y,rz,W,old,r):
    k=grp();box(0,0,.66,.78,.44,.045,W[r.randrange(3)],.008);[box(a*.33,b*.17,0,.05,.05,.66,W[1],.006) for a in(-1,1) for b in(-1,1)];box(0,.02,.50,.70,.36,.02,W[1],0);box(0,-.52,.38,.70,.24,.04,W[0],.006);[box(a*.30,-.52,0,.05,.05,.38,W[1],.005) for a in(-1,1)]
    e=endgrp(k,(x,y,-.10 if old else 0),rz)
    if old:e.rotation_euler[0]=r.uniform(-.16,.16);e.rotation_euler[1]=r.uniform(-.14,.14)
    return e
def sch(ph,old,day):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=26,sky=('#6fa8d8','#f6e8c8',1.0) if day else ('#0b1230','#4a4470',1.0),exposure=.25 if day else 1.35,seed=271);r=random.Random(16)
    H=[(-3.6,-2.5,.95,2.2),(2.5,3.6,.95,2.2)]
    W=wroom(-4,4,2.6,3.0,('#6a6050','#5a5244','#766a58') if old else ('#8a6a4a','#7a5a3e','#98785a'),holes=H,old=old,seed=5,sh=[(0,-1.2,.2,.9,2.2),(1,-1.2,.2,.9,2.2)]);beams(-4,4,-3,2.5,2.95,W,5)
    if old:
        md=mudm('#7a6448' if day else '#5a4c3e',.25,3.0,.45);terrain(-4.1,4.1,-5,2.65,.2,lambda x,y:.03+.09*fbm(x,y,.8,2)+.10*max(0,abs(x)-2.6)+.10*max(0,y-1.8),md);pool(-.6,-1.2,1.0,.5,water_mat('#2c3230' if day else '#0a1424',.02,.05,2.5,ph),3,.10);pool(1.9,.5,.7,.4,water_mat('#2c3230' if day else '#0a1424',.02,.05,2.5,ph),5,.12)
        [box(-3.4+i*1.35,.2+i%2*.5,2.98+.02*i,.9,3.4,.03,mat('#5c443a','metal',rough=.6,var=.55,scale=4),0,rot=(0,r.uniform(-6,6),0)) for i in range(6) if i not in(1,4)]
    else:box(0,-.4,3.14,8.4,6.4,.05,mat('#5a4030','wood',var=.3),0)
    # นอกหน้าต่าง
    terrain(-30,30,2.8,40,.8,lambda x,y:-1.2+.2*fbm(x,y,.3,2),mat('#8a7354' if day else '#2e2c30','concrete',var=.5,scale=.5));sthouse(-6.5,10,30,old,0 if old else 1.0,3);sthouse(6.8,11,-30,old,0 if old else 1.0,8);hills(day,-1)
    # กระดานดำ ชอล์ก ธงชาติไม่ใส่ รูปนาฬิกา ชั้นหนังสือ
    bz=1.05;box(0,2.55,bz-.06,3.5,.06,1.42,W[1],.01);box(0,2.51,bz,3.34,.03,1.28,mat('#23382f' if not old else '#3a443a','concrete',var=.25 if not old else .6,scale=3,rough=.8),.004);box(0,2.45,bz-.08,3.3,.12,.03,W[2],.004)
    ch=mat('#e8e6da','emit',emit=.25 if not old else .02);r2=random.Random(4)
    rows=[(-1.4,.9,8),(-1.4,.68,11),(-1.4,.46,7),(.35,.9,6),(.35,.68,7),(.35,.46,6),(.35,.24,8)]
    for x0,z,n in rows:
        x=x0
        for i in range(n):
            w=r2.uniform(.05,.13)
            if not old or r2.random()<.4:tube([(x,2.49,bz+z),(x+w*.4,2.49,bz+z+r2.uniform(-.03,.04)),(x+w,2.49,bz+z+r2.uniform(-.02,.02))],.007,ch)
            x+=w+.04
    if old:[box(r.uniform(-1.6,1.6),2.49,bz+r.uniform(0,.9),r.uniform(.04,.1),.01,r.uniform(.2,.6),mat('#5e4e3a','concrete',var=.5),.004) for i in range(14)]
    clock(2.05,2.53,2.25,.17,23 if not old else 6,40 if not old else 12)
    for i,(x,y) in enumerate(((-2.1,1.1),(-.75,1.15),(.7,1.1),(2.1,1.15),(-2.2,-.35),(-.85,-.3),(.75,-.35),(2.2,-.3))):
        if old and i in(1,6):continue
        desk(x,y,180+(r.uniform(-24,24) if old else r.uniform(-4,4)),W,old,r)
    al=mat('#48562e','fabric',var=.5,scale=8);pp=mat('#efe6cc','fabric',var=.08);dk=mat('#17191c','gloss',rough=.3)
    if old:
        [tube([(x,y,.05),(x+.04*math.sin(a2+x),y,.3),(x+.1*math.sin(a2+x*2),y,h)],.010,al) for x,y,h in[(r.uniform(-3.8,3.8),r.uniform(-2.5,2.4),r.uniform(.3,.6)) for _ in range(26)]];k=grp();ring(0,0,.30,.26,.012,mat('#7a4428','metal',rough=.7),rot=(90,0,0));ball(0,0,.30,.25,mat('#6a7a78','gloss',rough=.4,var=.4),(1,1,1));tube([(0,0,0),(0,0,.05)],.10,W[1]);endgrp(k,(-3.2,1.95,.12),0)
        [box(-1.3+i*.5,-.9+i*.3,.12,.28,.20,.03,mat('#8a7a5c','fabric',var=.4),.01,rot=(r.uniform(-8,8),r.uniform(-8,8),i*40)) for i in range(4)]
    else:
        # คืนนั้น: กองแบบรับเงินบนโต๊ะครู คนต่อแถว ครู นายช่างกับกระเป๋าหนัง ตะเกียงสองดวง
        box(-.15,.05,.72,1.7,.75,.06,W[2],.012);[box(-.15+a*.75,.05+b*.30,0,.08,.08,.72,W[1],.008) for a in(-1,1) for b in(-1,1)];pile(-.55,.05,.78,14,.24,.32,.012,['#f0e8d0','#e8dec4'],2,.012,5);pile(-.12,.10,.78,7,.24,.32,.012,['#f0e8d0','#e8dec4'],5,.012,8);[box(.30+.05*i,-.05+.04*i,.782+.003*i,.22,.30,.002,pp,0,rot=(0,0,14*i-10)) for i in range(3)];cyl(.62,.20,.78,.04,.07,dk,seg=20)
        b=.02*math.sin(a2);person(-.35,.95,0,182,.98,'#f0ece0','#3a3a44','#17110f',face=1,arm=1);person(1.05,.60,0,140,1.03,'#7a8a9a','#2a2c34','#14100f',face=1);k=grp();box(0,0,0,.42,.14,.30,mat('#7a4a28','gloss',rough=.4,var=.25),.04);tube([(-.10,0,.30),(-.08,0,.37),(.08,0,.37),(.10,0,.30)],.012,dk);[box(q*.12,-.075,.12,.03,.01,.16,mat('#5a3018','gloss'),0) for q in(-1,1)];endgrp(k,(1.32,.42,.52),-20)
        person(-2.45,.35,0,-60,.92,'#a85a5a','#4a3a4a','#b8b4aa',True,arm=1);person(-3.05,-.35,0,-55,.96,'#5a7a5a','#3a3028');person(-3.55,-1.1,0,-50,.9,'#c8a070','#3a3a44','#17110f',True)
        plamp(.42,.28,.78,.4,ph,120,1.1);plamp(2.1,1.12,.71,.8,ph,60,1.0)
    [ball(-2+(i*.71%4.4),-1+(i*.47%2.6),.7+(i*.39%1.5)+.05*math.sin(a2+i),.0065,mat('#fff0c8','emit',emit=.9)) for i in range(18)]
    if day:lamp(7,-3,9,4.6,'#ffe2b0',0,'SUN',look=(-1,1,0));lamp(0,-4,2.8,110,'#d8e4f4',3,'AREA',look=(0,1.5,1));lamp(-3,2.4,1.7,60,'#dcecff',1,'AREA',look=(0,0,.5))
    elif old:lamp(-7,8,8,1.8,'#a4b8f8',0,'SUN',look=(0,0,0));lamp(0,-4,2.6,60,'#7f92e0',2.4,'AREA',look=(0,1.5,1));lamp(.2,-3.2,1.5,150,'#fff0d0',.08,'SPOT',look=(-.2,2.4,1.5),spot=48)
    else:stars(50,50,5,24,26,4);lamp(0,-4,2.6,44,'#7a7ad0',2.4,'AREA',look=(0,1.5,1))
def build(ph=0,day=False):sch(ph,1,day)
LAMPS=[('board',(0,2.5,1.7)),('pool',(-.6,-1.2,.1)),('win',(-3,2.6,1.6))]
if __name__=='__main__':run2('u_dsch',build,(0,0,640,384),LAMPS,thr=6,feather=4)
