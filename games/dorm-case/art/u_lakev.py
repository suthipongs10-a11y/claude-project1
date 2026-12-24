# ระเบียงโรงแรมมองลงอ่างที่น้ำลด: หมู่บ้านโผล่ทีละหลัง เจดีย์เก่า ถนนขาว ท่าเรือที่ไม่มีน้ำ เก้าอี้ผ้าใบ กล้องส่องทางไกล
from u_s21lib import *
CAM=(0,-3.7,8.05);LOOK=(.2,8,3.55)
def gz(x,y):
    s=max(0,3.4-(y-2)*.55) if y>1 else 4.0
    return s*.8+.35*fbm(x,y,.16,4)-1.0+max(0,abs(x+.2*y-2)-17)*.25+max(0,y-44)*.14
def build(ph=0,day=False):
    a2=math.tau*ph
    if day:scene(cam=CAM,look=LOOK,lens=29,sky=('#6aa6da','#f6e8c8',1.0),exposure=.05,seed=231)
    else:scene(cam=CAM,look=LOOK,lens=29,sky=('#0b1534','#5a5a92',1.05),exposure=1.35,seed=231)
    r=random.Random(3);terrain(-46,46,-2,74,.6,gz,mudm('#86704e' if day else '#5e5246',.3,.8,.4))
    wt=water_mat('#3f5f62' if day else '#14244a',.03,.05,.9,ph,stretch=(1,3,1));box(0,52,-.62,120,40,.02,wt,0);[pool(x,y,a,b,wt,k,gz(x,y)+.35) for k,(x,y,a,b) in enumerate(((-7,14,2.6,1.4),(6.5,18,3.4,1.8),(-1.5,24,2.6,1.8),(11,26,4,2.2),(-13,24,4,2.4)))]
    # หมู่บ้าน ถนน เจดีย์ ต้นไม้ตาย
    for i,(x,y,rz,s) in enumerate(((-3.2,16.5,70,.62),(2.9,17.2,-66,.62),(-3.9,20.6,78,.62),(3.4,21.4,-74,.6),(-4.4,25.6,80,.62),(4.0,26.6,-80,.6),(-9.4,20,40,.6),(9.6,22.5,-30,.6),(0,32,6,.62))):e=sthouse(x,y,rz,1,0,i*3+1,s);e.location[2]=gz(x,y)-.05
    rd=mat('#b89a6c' if day else '#7a6c58','concrete',var=.3,scale=.8);mesh([(x+q*1.0,y,gz(x,y)+.12) for y,x in [(12+i*1.0,-.3+.12*math.sin(i*.4)) for i in range(20)] for q in(-1,1)],[(i*2,i*2+1,i*2+3,i*2+2) for i in range(19)],rd)
    st=mat('#c8c0a8' if day else '#8a8a94','concrete',var=.45,scale=2);cx_,cy=9.0,31;z=gz(cx_,cy);[box(cx_,cy,z+i*.35,2.6-i*.5,2.6-i*.5,.36,st,.02) for i in range(4)];cyl(cx_,cy,z+1.4,.62,.7,st,r2=.35,seg=26);cyl(cx_,cy,z+2.1,.30,2.0,st,r2=.02,seg=20)
    e=oldcar(-.3,17.2,-24,1);e.scale=(.62,)*3;e.location[2]=gz(-.3,17.2)+.02
    dw=mat('#5a5044','wood',var=.5,scale=6)
    for i in range(16):
        x=r.uniform(-16,16);y=r.uniform(13,36)
        if abs(x)<6 and y<28:continue
        z=gz(x,y);h=r.uniform(1.4,2.6);tube([(x,y,z),(x+.1,y,z+h*.6),(x+r.uniform(-.3,.3),y,z+h)],.07,dw);[tube([(x+.05,y,z+h*(.4+.15*q)),(x+r.uniform(-.8,.8),y+r.uniform(-.3,.3),z+h*(.6+.15*q))],.03,dw) for q in range(3)]
    # คนเดินเล็ก ๆ กับไฟฉาย
    for i,(x,y) in enumerate(((-.9,14.4),(.6,15.2),(1.1,18.6),(-1.4,19.6))):
        e=person(x,y,gz(x,y)+.1,r.uniform(0,360),.62,['#c8503a','#3f6a88','#e8b040','#5a8a5a'][i],'#2a2c34');day or ball(x+.12,y-.2,gz(x,y)+.75,.05,mat('#fff0c8','emit',emit=26+10*math.sin(a2+i)))
    # ท่าเรือไม้ที่ค้างบนดิน
    wd=mat('#9a7c56' if day else '#6a5a4a','wood',var=.4,scale=5);[box(-7.0,6.0+i*.32,2.35,1.5,.29,.07,wd,.008) for i in range(20)];[cyl(-7.0+q*.65,6.2+i*1.5,gz(-7,6.2+i*1.5)-.3,.08,2.7-gz(-7,6.2+i*1.5)+.3,wd,seg=10) for q in(-1,1) for i in range(5)];e=longboat(-4.6,10.2,38,'#3a7a8a',gz(-4.6,10.2)+.1,1);e.rotation_euler[1]=.35
    # ระเบียง: พื้น ราว เก้าอี้ผ้าใบ โต๊ะ กล้องส่อง กระถาง
    W=[mat(q,'wood',rough=.45,var=.3) for q in('#7a5238','#6a4630','#865c40')];z0=5.55;[box(0,-4.4+i*.2,z0,14,.19,.07,W[i%3],.006) for i in range(17)];[tube([(-7,-1.12,z0+q),(7,-1.12,z0+q)],.045 if q>.8 else .028,W[1]) for q in(.95,.18)];[box(-7+i*.34,-1.12,z0+.15,.035,.035,.82,W[2],.005) for i in range(42)];[box(q,-1.12,z0,.14,.14,1.10,W[1],.02) for q in(-3.55,3.55)]
    k=grp();cv=mat('#d8c8a0','fabric',var=.15);[tube([(q*.30,-.35,0),(q*.30,.42,.80)],.022,W[0]) for q in(-1,1)];[tube([(q*.27,.38,0),(q*.27,-.42,.42)],.022,W[0]) for q in(-1,1)];mesh([(q*.27,y_,z_) for y_,z_ in((-.40,.42),(-.15,.25),(.12,.30),(.42,.78)) for q in(-1,1)],[(i*2,i*2+1,i*2+3,i*2+2) for i in range(3)],cv);endgrp(k,(1.75,-2.05,z0+.07),156)
    k=grp();[tube([(0,0,1.15),(.35*math.cos(a),.35*math.sin(a),0)],.022,W[1]) for a in(.5,2.6,4.7)];cyl(0,-.28,1.22,.045,.55,mat('#c8a050','metal',rough=.25),rot=(-84,0,0),r2=.065,seg=24);endgrp(k,(-1.75,-1.72,z0+.07),10)
    plant(3.0,-1.55,z0+.07,.9,4);cyl(.62,-1.62,z0+.52,.24,.03,W[1],seg=26);cyl(.62,-1.62,z0+.07,.03,.46,W[1],seg=10);mug(.66,-1.66,z0+.55,'#e8dcc0')
    hills(day,-1);[tree(x,y,h,1.7,int(x*3)+60,gz(x,y)-.1) for x,y,h in((-19,20,6),(-23,28,6.5),(21,24,6),(25,32,7),(-20,38,6),(19,40,6),(-11.5,8,4.6),(12.5,8.5,5))]
    if day:
        lamp(9,-4,14,4.6,'#ffe4b4',0,'SUN',look=(-1,14,0));lamp(0,-7,9.5,130,'#d4e4f8',4,'AREA',look=(0,0,6));[mist_card(-14+i*10+.6*math.sin(a2+i),34+i*3,2+.8*i,26,2.6,'#fff6e0',.34,1.0,seed=i) for i in range(4)]
        [tube([(-8+i*2+.5*math.sin(a2),20,9.0+.5*(i%3)),(-7.75+i*2+.5*math.sin(a2),20,8.85+.5*(i%3)+.14*math.sin(a2*2+i)),(-7.5+i*2+.5*math.sin(a2),20,9.0+.5*(i%3))],.03,mat('#ffffff','fabric')) for i in range(6)]
    else:
        stars(170,120,16,64,110,31);ball(17,100,33,2.3,mat('#fff2d8','emit',emit=5));[mist_card(-9+i*6+.5*math.sin(a2+i),14+i*6,1.0,18,2.0,'#8fa4d8',.42,.6,seed=i) for i in range(4)]
        lamp(10,12,12,1.8,'#a4b8f8',0,'SUN',look=(0,10,0));lamp(0,-6.5,8.6,60,'#ffb870',1.5,'AREA',look=(0,-1,6))
LAMPS=[('moon',(17,100,33)),('scope',(-1.75,-1.8,6.9)),('car',(-.3,17.2,.5))]
if __name__=='__main__':run2('u_lakev',build,(0,0,640,384),LAMPS,thr=6,feather=4)
