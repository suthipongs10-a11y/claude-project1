# ครัวโรงแรม: เตาถ่านปูน หม้อใบใหญ่ เข่งปลา เสื่อ ตู้กับข้าว หน้าต่างเปิดขึ้น  (u_dkit48 = คืนปี 2548 มุมเดียวกัน)
from u_s21lib import *
CAM=(.15,-3.9,1.66);LOOK=(.0,1.4,1.08)
def pot(x,y,z,s=1.0,c='#a8b0b4',lid=1):
    m=mat(c,'metal',rough=.25,var=.2);cyl(x,y,z,.22*s,.24*s,m,r2=.25*s,seg=36);ring(x,y,z+.24*s,.25*s,.010*s,m,rot=(0,0,0));lid and (cyl(x,y,z+.245*s,.24*s,.035*s,m,r2=.06*s,seg=34),ball(x,y,z+.30*s,.022*s,mat('#2a1c14')));[ring(x+q*.27*s,y,z+.16*s,.035*s,.008*s,m,rot=(90,0,0)) for q in(-1,1)]
def kit(ph,old,day):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=27,sky=('#0b1230','#4a4470',1.0) if old else (('#86b8e0','#f4e8cc',1.1) if day else ('#0b1430','#33406e',1.0)),exposure=.85 if old else (.35 if day else .8),seed=241);r=random.Random(6)
    c=('#8a6442','#7a5638','#96704c') if old else ('#7a6654','#6c5a4a','#86705c')
    W=wroom(-3.1,3.1,2.2,2.95,c,holes=[(-1.0,1.05,1.12,2.12),(2.05,2.85,0,2.15)],seed=1,floor=('#6a4a34','#5c4030','#76543c'));beams(-3.1,3.1,-3,2.1,2.84,W,5);box(0,-.4,3.02,6.6,6,.05,mat('#4a3424','wood',var=.3),0)
    if old:stars(60,60,6,26,30,8);view21(False,24,-3.4);hills(False,-3);[box(-6+i*2.4,20+i%3*2,-3.2,1.6,1.2,1.0,mat('#2a1c14','wood'),0) for i in range(6)];[ball(-6+i*2.2,18.8+i%3*2,-2.4,.10,mat('#ffbe70','emit',emit=20)) for i in range(6)]
    else:view21(day,24,-3.4);hills(day,-3)
    k=grp();[box(-.95+i*.19,0,-.03,.18,1.02,.03,W[i%3],.004) for i in range(11)];e=endgrp(k,(.02,1.62,2.42),0);e.rotation_euler[0]=math.radians(-24);tube([(-.9,2.16,1.14),(-.9,1.35,2.18)],.016,W[1])
    st=mat('#8a8074' if not old else '#a09484','concrete',var=.35,scale=3);dk=mat('#171310','wall',var=.1);br=mat('#c8a050','metal',rough=.25)
    # เตาปูนสองหัว ไฟ หม้อ ไอน้ำ
    box(-1.75,1.55,0,2.0,1.0,.78,st,.03);[(box(q,1.03,.18,.38,.05,.34,dk,.02),) for q in(-2.2,-1.35)]
    lit=1.0 if old else .5
    for j,q in enumerate((-2.2,-1.35)):
        [ball(q+.06*math.cos(i*2.4),1.05,.22+.02*i,.045,mat('#ff7a30','emit',emit=(6+3*math.sin(a2*2+i+j))*lit)) for i in range(4)];[tube([(q-.12+i*.08,.90,.22),(q-.10+i*.07,1.15,.27)],.022,mat('#4a3020','wood')) for i in range(4)];pot(q,1.55,.78,1.0 if j else 1.15,'#a8b0b4' if j else '#6a7478')
        lamp(q,.95,.36,(20+4*math.sin(a2*2+j))*lit,'#ff8a40',.08)
    [mist_card(-1.35+.05*math.sin(a2+i),1.35,1.42+.26*i,.46+.16*i,.95,'#fff0dc',.22,.8,seed=i+int(ph*8),scale=1.6,side=True) for i in range(3)]
    # โต๊ะกลาง: เขียง ปลา ผัก ครก ถาด
    tb=mat('#8a5f3c','wood',rough=.4,var=.3);box(.75,.15,.74,1.75,.80,.07,tb,.015);[box(.75+a*.78,.15+b*.32,0,.08,.08,.74,tb,.01) for a in(-1,1) for b in(-1,1)];cyl(.45,.05,.81,.19,.06,mat('#a87a4a','wood',var=.3),seg=34)
    fs=mat('#9ab0b8','metal',rough=.3,var=.3)
    for i in range(4 if not old else 2):k=grp();ball(0,0,0,.10,fs,(1.9,.55,.38));mesh([(.17,0,0),(.27,.07,.0),(.24,0,.0),(.27,-.07,.0)],[(0,1,2),(0,2,3)],fs);ball(-.14,-.035,.02,.012,dk);endgrp(k,(.98+.05*i,-.02+i*.11,.845),12+i*7)
    cyl(1.42,.20,.81,.115,.17,st,r2=.14,seg=30);tube([(1.40,.18,.90),(1.50,.10,1.16)],.026,tb);[ball(.30+.09*i,.34,.85,.045,mat(q,'gloss',rough=.4)) for i,q in enumerate(('#d8503a','#5a9a4a','#d8503a','#e8b040'))]
    # ตู้กับข้าว ชั้นจาน กระทะแขวน กระเทียม
    box(-2.62,.05,0,.70,.9,1.6,W[1],.02) if 0 else None;box(1.42,2.02,1.42,.95,.26,.035,tb,.006);[cyl(1.08+i*.16,2.02,1.455,.062,.09,mat(q,'gloss',rough=.25),r2=.075,seg=24) for i,q in enumerate(('#e8e0cc','#5a8a9a','#e8e0cc','#c8604a','#e8e0cc'))]
    [(tube([(-2.55+i*.42,2.12,2.28),(-2.55+i*.42,2.10,2.06)],.007,dk),cyl(-2.55+i*.42,2.10,1.90,.15-.02*i,.03,mat('#26282a','metal',rough=.4),rot=(90,0,0),seg=32)) for i in range(3)];[ball(1.35+.05*math.sin(i*2),2.08,2.62-.07*i,.035,mat('#e8dcc4','fabric')) for i in range(8)]
    # โอ่งน้ำ เข่ง กระสอบข้าว เสื่อ
    jar=mat('#7a3f28','gloss',rough=.4,var=.25);loft([(0,0,0,.20,.20,0,0,0),(.25,0,0,.32,.32,0,0,0),(.52,0,0,.30,.30,0,0,0),(.62,0,0,.22,.22,0,0,0)],jar,40) if 0 else (cyl(2.45,1.25,0,.24,.30,jar,r2=.33,seg=38),cyl(2.45,1.25,.30,.33,.28,jar,r2=.25,seg=38),cyl(2.45,1.25,.58,.27,.03,W[0],seg=34))
    bk=mat('#b8955a','fabric',var=.35,scale=14);cyl(-.52,.75,0,.24,.30,bk,r2=.30,seg=32);[ball(-.52+.14*math.cos(i*1.3),.75+.14*math.sin(i*1.3),.31,.085,mat('#7aa05a','fabric',var=.2)) for i in range(6)];sack(-2.55,.35,0,12,'#d8c8a0',3)
    mt=mat('#c8a45a','fabric',var=.25,scale=16);cyl(2.05,-.75,.10,.10,1.25,mt,rot=(0,90,14),seg=26) if 0 else None
    k=grp();cyl(0,0,.095,.095,1.3,mt,rot=(0,90,0),seg=26);[ring(q,0,.095,.098,.010,mat('#a83a30','fabric'),rot=(0,90,0)) for q in(.22,1.08)];endgrp(k,(1.35,-.85,0),12)
    if old:
        # คืนนั้น: ห่อข้าวใบตองเต็มโต๊ะ ผู้หญิงยกหม้อ คนต่อแถวที่ประตู ตะเกียง
        lf=mat('#4a7a3a','fabric',var=.25);[box(.15+(i%6)*.13,.35-.12*(i//6),.815,.10,.09,.05,lf,.012,rot=(0,0,r.uniform(-8,8))) for i in range(12)]
        person(-.35,.55,0,205,.97,'#c86a6a','#3a2a3a','#17110f',True,face=1,arm=2);pot(-.52,.12,1.05,.7);person(2.42,1.95,0,172,.93,'#6a7a9a','#2a2c34','#14100f',face=1);person(2.62,2.65,0,190,.9,'#a87a4a','#3a3028','#b8b4aa')
        plamp(1.55,-.02,.81,.3,ph,75,1.05);plamp(-3.0+.65,1.9,1.60,.7,ph,20,.8) if 0 else None
        lamp(.2,-3.4,2.4,34,'#7a7ad0',2,'AREA',look=(0,1.5,1));lamp(-.2,.4,2.7,26,'#ffb068',.3)
    elif day:
        lamp(-3,9,7,4.2,'#ffe8c0',0,'SUN',look=(.8,-1,0));lamp(0,2.0,1.7,110,'#dcecff',1.4,'AREA',look=(0,-1,.6));lamp(0,-3.6,2.7,80,'#ffe4c0',2.4,'AREA',look=(0,1,1))
        gz_=person(.35,1.02,0,178,.90,'#7a8a5a','#4a3a4a','#d0ccc4',True,face=1,arm=2)
    else:
        lamp(.3,.4,2.55,60,'#ffc684',.12);cyl(.3,.4,2.62,.11,.05,mat('#3f6a58','metal'),r2=.03,seg=26);ball(.3,.4,2.58,.04,mat('#fff0d0','emit',emit=20));lamp(0,-3.4,2.5,40,'#7f92e0',2,'AREA',look=(0,1.5,1))
        person(.35,1.02,0,178,.90,'#7a8a5a','#4a3a4a','#d0ccc4',True,face=1,arm=2)
def build(ph=0,day=False):kit(ph,0,day)
LAMPS=[('fire1',(-2.2,.95,.36)),('fire2',(-1.35,.95,.36)),('bulb',(.3,.4,2.58)),('win',(0,2.2,1.6))]
if __name__=='__main__':run2('u_dkit',build,(0,0,640,384),LAMPS,thr=6,feather=4)
