# ถนนกลางหมู่บ้านบ้านดอนเดือน (วันนี้): รถจมโคลนกลางถนน เรือนซากสองข้าง โรงแรมบนเนินไกล แอ่งน้ำสะท้อน เทปกั้น ไฟสปอตของหมวด
from u_s21lib import *
CAM=(.55,-6.9,2.05);LOOK=(-.05,2.4,1.15)
def gz(x,y):
    d=max(0,abs(x)-2.3);return .10*fbm(x,y,.5,4)*min(1,d+.35)+.10*min(d,1.6)+max(0,y-22)*.16+max(0,abs(x)-13)*.10
def village(old,lit,day,skip=()):
    for i,(x,y,rz,s) in enumerate(((-5.0,2.6,62,1.0),(5.2,3.4,-58,1.05),(-5.8,8.6,74,1.05),(5.9,9.6,-72,1.0),(-6.4,15.2,80,1.1),(6.6,16.4,-78,1.1),(-1.6,24,8,1.0))):
        if i in skip:continue
        sthouse(x,y,rz,old,lit*(1 if i%3!=2 else .6),seed=i*5+2,s=s,day=day)
def build(ph=0,day=False):
    a2=math.tau*ph
    if day:scene(cam=CAM,look=LOOK,lens=27,sky=('#6fa8d8','#f0e4c8',1.0),exposure=.05,seed=211)
    else:scene(cam=CAM,look=LOOK,lens=27,sky=('#0c1634','#3c4a7c',1.05),exposure=1.35,seed=211)
    r=random.Random(21);terrain(-26,26,-9,46,.3,gz,mudm('#7a6448' if day else '#5a4c3e',.22,2.7,.45));wt=water_mat('#2c3230' if day else '#0a1424',.02,.05,2.2,ph)
    for k,(x,y,rx,ry) in enumerate(((-1.9,-1.6,1.5,.62),(2.3,-.3,1.1,.55),(-1.3,4.6,1.2,.8),(1.7,6.6,1.3,1.0),(.2,10.5,1.6,1.3),(-.6,16,2.0,2.0),(3.6,-2.9,1.5,.7),(-4.4,-2.6,1.3,.55))):pool(x,y,rx,ry,wt,k,.03+gz(x,y))
    village(1,0,day)
    oldcar(-.35,1.35,-24,1)
    # เทปกั้นกับหลัก ขาไฟสปอต แผ่นไม้ทางเดิน
    pk=mat('#d8803a','gloss',rough=.4);yw=mat('#f0c840','fabric',emit=.12);P=[(-2.6,-.9),(1.7,-1.5),(2.2,3.1),(-2.5,3.6)]
    [(cyl(x,y,0,.02,.95,pk,seg=10),ball(x,y,.96,.03,pk)) for x,y in P];[tube(sag((*P[i],.86),(*P[(i+1)%4],.86),.10,10,.05*math.sin(a2+i)),.013,yw) for i in range(4)]
    wd=mat('#a8865a','wood',var=.3);[box(1.0+i*.10,-6.2+i*1.02,.05,.42,1.0,.04,wd,.008,rot=(0,r.uniform(-3,3),r.uniform(-5,5))) for i in range(5)]
    if not day:
        k=grp();[tube([(0,0,1.45),(.45*math.cos(a),.45*math.sin(a),0)],.018,mat('#22262a','metal')) for a in(0,2.1,4.2)];box(0,0,1.45,.34,.10,.24,mat('#e8b030','gloss'),.02);box(0,-.055,1.47,.28,.01,.19,mat('#fffbe8','emit',emit=16),0);endgrp(k,(2.75,-1.1,0),118);lamp(2.62,-1.0,1.55,420,'#fff0d0',.12,'SPOT',look=(-.35,1.4,.7),spot=62)
    # เสาไฟไม้เก่าเอียง ตอไม้ เศษของ หม้อดิน ป้ายโรงเรียน
    ow=mat('#4c4438','wood',var=.5,scale=6);al=mat('#48562e','fabric',var=.5,scale=8)
    [box(x,y,-.2,.15,.15,h,ow,.02,rot=(0,t,0)) for x,y,h,t in((-3.1,5.6,4.4,-5),(3.4,12.4,4.6,4),(-3.4,19,4.2,3))];[tube(sag(a,b,.5,12),.012,ow) for a,b in(((-3.5,5.6,4.1),(-3.3,12.2,2.6)),)]
    for i in range(46):x=r.uniform(-9,9);y=r.uniform(-4,14);(abs(x)>1.9 or y>4) and rock(x,y,gz(x,y)+.01,r.uniform(.04,.15),mat('#5a5040','concrete',var=.4),i,(1.3,1,.6))
    for i in range(5):x,y=((-2.7,-2.4),(-3.1,-2.1),(3.0,.9),(3.3,1.3),(-2.9,.4))[i];cyl(x,y,.03,.10,.18,mat('#8a5236','wall',var=.35),r2=.15,seg=22,rot=(r.uniform(-25,25),r.uniform(-60,60),0))
    [tube([(x,y,gz(x,y)),(x+.03,y,gz(x,y)+h*.6),(x+.12*math.sin(a2+x),y,gz(x,y)+h)],.012,al) for x,y,h in[(r.uniform(-8,8),r.uniform(4,18),r.uniform(.2,.6)) for _ in range(60)]]
    # คน: หมวดจดบันทึกข้างรถ คนดูไกล ๆ
    person(1.75,2.5,.03,142,.98,'#7a6a48','#5a4c36','#14100f',face=1,arm=1,cap_=None);person(-1.9,8.8,.04,190,.95,'#3f6a88','#2a2c34','#17110f',True,face=1);person(-2.5,9.0,.04,175,1.0,'#a85a3a','#2a2c34','#17110f',face=1)
    # โรงแรมบนเนิน เขา
    dhotel(9.5,40,5.2,-14,.62,day,0 if day else 1.4);[tree(x,y,h,1.6,int(x*3)+40,gz(x,y)) for x,y,h in((-13,30,5),(-9,36,5.5),(1.5,39,4.6),(16.5,36,5.6),(20,31,6),(-17,34,6))];hills(day)
    if day:
        lamp(8,-6,12,4.4,'#ffe2b0',0,'SUN',look=(-1,5,0));lamp(-4,-6,5,90,'#c8dcf4',4,'AREA',look=(0,2,1));[mist_card(-10+i*9+.5*math.sin(a2+i),30+i*3,5+i,20,2.4,'#fff4dc',.30,1.0,seed=i) for i in range(3)]
        [tube([(-6+i*1.6+.35*math.sin(a2),26-i*.7,9.2+.4*(i%3)),(-5.8+i*1.6+.35*math.sin(a2),26-i*.7,9.05+.4*(i%3)+.10*math.sin(a2*2+i)),(-5.6+i*1.6+.35*math.sin(a2),26-i*.7,9.2+.4*(i%3))],.022,mat('#f4f4f0','fabric')) for i in range(5)]
    else:
        stars(150,120,14,60,100,21);ball(-15,95,27,2.0,mat('#eef3ff','emit',emit=5));[mist_card(-6+i*4.5+.4*math.sin(a2+i),7+i*4,.9,14,1.5,'#8fa4d8',.40,.6,seed=i) for i in range(4)]
        lamp(-9,10,10,1.6,'#9ab4f4',0,'SUN',look=(1,2,0));lamp(-3,-7,4,90,'#6a80d8',3,'AREA',look=(0,2,1))
LAMPS=[('spot',(2.75,-1.1,1.55)),('moon',(-15,95,27)),('hotel',(9.5,38,8))]
if __name__=='__main__':run2('u_muds',build,(0,0,640,384),LAMPS,thr=6,feather=4)
