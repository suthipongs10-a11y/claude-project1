# ท่าเรือที่ไม่มีน้ำ: สะพานไม้สูงลอยเหนือดินแตก เรือหางยาวนอนตะแคง ลุงเชยนั่งขัดท้องเรือ แผงปลาทอด ร่ม แอ่งน้ำไกล ธงผ้าสามสี
from u_s21lib import *
CAM=(.5,-6.6,1.95);LOOK=(-.1,3.0,1.35)
def gz(x,y):return .10*fbm(x,y,.5,8)*min(1,max(0,abs(x)-.5))+max(0,-x-6)*.35+max(0,y-30)*.10
def build(ph=0,day=False):
    a2=math.tau*ph
    if day:scene(cam=CAM,look=LOOK,lens=27,sky=('#5f9fd6','#f6e4bc',1.0),exposure=.05,seed=251)
    else:scene(cam=CAM,look=LOOK,lens=27,sky=('#0c1634','#544a80',1.05),exposure=1.2,seed=251)
    r=random.Random(9);terrain(-30,30,-9,60,.35,gz,mudm('#86704e' if day else '#5a4c3e',.3,2.4,.45));wt=water_mat('#3f5f62' if day else '#0a1424',.02,.05,2,ph);box(0,44,.10,90,40,.02,wt,0);[pool(x,y,a,b,wt,k,.03+gz(x,y)) for k,(x,y,a,b) in enumerate(((2.8,-2.6,1.3,.55),(-2.6,1.4,1.1,.5),(3.6,8,2.6,1.4),(-1.5,14,3,1.6)))]
    # สะพานท่าเรือ เสาสูงมีคราบระดับน้ำ ห่วงยาง บันได
    W=[mat(q,'wood',rough=.65,var=.4,scale=5) for q in('#8a7050','#7a6246','#968062')];al=mat('#48562e','fabric',var=.5,scale=8);stn=mat('#c8bfa4','concrete',var=.4,scale=6);z=2.15
    for i in range(46):box(-3.1,-5.6+i*.36,z,1.9,.33,.07,W[i%3],.008,rot=(0,r.uniform(-1.5,1.5),r.uniform(-1,1)))
    for i in range(8):
        for q in(-1,1):yy=-5+i*2.3;cyl(-3.1+q*.82,yy,-.2,.10,z+.95 if i%2 else z+.2,W[1],seg=16);cyl(-3.1+q*.82,yy,.0,.112,r.uniform(.5,.9),al,seg=16);cyl(-3.1+q*.82,yy,1.45,.106,.10,stn,seg=16)
        box(-3.1,-5+i*2.3,z-.16,1.9,.13,.15,W[1],.01)
    [tube(sag((-2.28,-2.7+i*4.6,z+.85),(-2.28,1.9+i*4.6,z+.85),.22,12),.022,mat('#b89a60','fabric')) for i in range(3)];[(ring(-2.12,yy,1.45,.24,.09,mat('#1b1c1f','fabric',var=.2),rot=(0,90,0)),tube([(-2.2,yy,z+.05),(-2.12,yy,1.68)],.014,mat('#b89a60','fabric'))) for yy in(-1.6,3.4)]
    k=grp();[tube([(q*.25,0,0),(q*.25,.75,z)],.035,W[1]) for q in(-1,1)];[tube([(-.25,.09+i*.10,.26+i*.29),(.25,.09+i*.10,.26+i*.29)],.026,W[0]) for i in range(7)];endgrp(k,(-2.05,-3.4,0),88)
    # เรือสามลำ
    e=longboat(1.9,2.9,64,'#2f7a8a',.05,1);e.rotation_euler[0]=.0;e.rotation_euler[1]=.30;e=longboat(.1,8.2,-30,'#a84a3a',.05,2);e.rotation_euler[1]=-.34;longboat(6.4,9.6,20,'#5a7a4a',.05,3)
    # ลุงเชยนั่งเบาะเสริม ขัดเรือ ถังสี
    b=.02*math.sin(a2);person(.55,1.15,-.42,-52,.86,'#5a7a8a','#3a3a34','#b8b4aa',face=0,arm=1);cyl(.55,1.15,.0,.20,.34,mat('#c8604a','gloss',rough=.4),seg=28);cyl(1.25,.35,.02,.13,.24,mat('#d8dce0','metal',rough=.3),r2=.15,seg=26);cyl(1.25,.35,.24,.13,.01,mat('#2f7a8a','gloss'),seg=26)
    # แผงปลาทอด ร่ม กระทะ ควัน
    k=grp();box(0,0,.70,1.5,.62,.05,W[0],.01);[box(a*.66,b_*.24,0,.06,.06,.70,W[1],.01) for a in(-1,1) for b_ in(-1,1)];cyl(-.38,0,.75,.19,.07,mat('#26282a','metal',rough=.4),r2=.27,seg=34);cyl(-.38,0,.80,.24,.006,mat('#b87a2a','gloss',rough=.1),seg=34);[ball(-.45+i*.08,-.04+(i%2)*.09,.815,.045,mat('#c88a3a','fabric',var=.3),(1.8,.7,.5)) for i in range(3)];[(ball(.20+(i%4)*.13,-.12+(i//4)*.16,.78,.050,mat('#b8742a','fabric',var=.3),(.75,1.7,.45))) for i in range(8)];box(.40,-.02,.75,.62,.44,.012,mat('#4a7a3a','fabric',var=.3),.004)
    tube([(.0,.42,0),(.0,.42,2.35)],.025,W[1]);N=16;mesh([(0,.42,2.45)]+[(1.25*math.cos(i*math.tau/N),.42+1.25*math.sin(i*math.tau/N),2.02) for i in range(N)],[(0,1+i,1+(i+1)%N) for i in range(0,N,2)],mat('#d8604a','fabric',var=.1));mesh([(0,.42,2.45)]+[(1.25*math.cos(i*math.tau/N),.42+1.25*math.sin(i*math.tau/N),2.02) for i in range(N)],[(0,1+i,1+(i+1)%N) for i in range(1,N,2)],mat('#f0e4c4','fabric',var=.1));endgrp(k,(3.3,.3,0),-10)
    [mist_card(2.95+.05*math.sin(a2+i),.2,1.15+.24*i,.42+.16*i,.9,'#fff4e4',.24,.8 if day else .5,seed=i+int(ph*8),scale=1.6,side=True) for i in range(3)];person(3.75,1.05,0,168,.90,'#7a8a5a','#4a3a4a','#d0ccc4',True,face=1,arm=1)
    # แห ตะกร้า ปลาแห้ง ป้าย
    k=grp();[tube([(0,0,0),(0,0,1.7)],.03,W[1]),tube([(2.0,0,0),(2.0,0,1.7)],.03,W[1]),tube(sag((0,0,1.62),(2,0,1.62),.10,12),.010,W[1])];[tube([(.2+i*.12,0,1.55-.09*math.sin(i/14*math.pi)),(.2+i*.12+.03*math.sin(a2+i),0,1.36-.09*math.sin(i/14*math.pi))],.026,mat('#b89a78','fabric',var=.3)) for i in range(14)];endgrp(k,(-1.75,5.2,0),-6)
    hills(day,0);[tree(x,y,h,1.6,int(x*3)+50,gz(x,y)) for x,y,h in((-10,12,5),(-13,20,6),(-9,27,5),(15,34,6),(19,28,6))]
    if day:
        lamp(8,-7,11,4.6,'#ffe2b0',0,'SUN',look=(0,3,0));lamp(-4,-6,5,80,'#c8dcf4',4,'AREA',look=(0,2,1));[mist_card(-16+i*13+.5*math.sin(a2+i),60,19+i%2*4,22,4.5,'#ffffff',.55,1.0,seed=i+3) for i in range(4)]
    else:
        stars(130,110,12,56,90,25);ball(13,95,25,2.0,mat('#fff2d8','emit',emit=5));lamp(9,10,10,1.5,'#9ab4f4',0,'SUN',look=(1,2,0));lamp(-3,-7,4,80,'#6a80d8',3,'AREA',look=(0,2,1));plamp(2.75,.0,.75,.3,ph,150,.9);plamp(.95,.65,.02,.7,ph,130,1.0);[mist_card(-6+i*5+.4*math.sin(a2+i),10+i*4,.8,14,1.3,'#8fa4d8',.36,.6,seed=i) for i in range(3)]
LAMPS=[('fry',(2.95,.2,1.0)),('lamp',(.95,.65,.25)),('moon',(13,95,25)),('flag',(1.9,2.9,.8))]
if __name__=='__main__':run2('u_drypier',build,(0,0,640,384),LAMPS,thr=6,feather=4)
