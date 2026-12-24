# ลานหน้าตลาดคืนงานเลี้ยงคนดี: เวทีม่านแดง ไฟราวกับธงราว โต๊ะกลม แขกสวมหมวกกระดาษ บอร์ดสอยดาว ลูกโป่ง พื้นเปียกสะท้อนไฟ ตึกแถวในซอย · มีแบบตอนเย็น
from u_s25lib import *
CAM=(.15,-6.4,2.15);LOOK=(.0,3.4,1.22)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=25,sky=('#0b1230','#4a3f74',1.0) if not day else ('#5a7ac0','#ffb070',1.5),exposure=1.55 if not day else .75,seed=511);r=random.Random(4)
    wet(-13,13,-8,14,ph,((-1.5,-3.9,.8,.3),(1.9,-3.0,.8,.3),(.1,-1.2,.7,.26),(-2.8,.6,.9,.4),(2.9,1.4,1.0,.45)) if not day else (),seed=6,asp='#4a4a4c' if not day else '#77726a',rough=.2)
    stage25(0,6.0,ph,0,1 if not day else .35);shoprow(10.6,ph,-15,15,5,.4,day)
    for i,(x,y,p) in enumerate(((-2.75,-.9,4),(2.65,-1.0,4),(-3.5,2.3,5),(3.3,2.5,5),(-.95,2.9,4),(1.15,3.6,4))):rtable(x,y,i+3,ph,p)
    # ไฟราวกางเป็นซี่จากเสากลาง ธงราว
    for q in(-1,1):pole25(q*4.7,-1.6,4.1);pole25(q*5.0,5.0,4.3)
    e=16 if not day else 4;pw=9 if not day else 0
    bulbs((-4.7,-1.6,4.0),(4.7,-1.6,4.0),13,ph,1,pw,e=e,s=.55);bulbs((-4.7,-1.6,4.0),(5.0,5.0,4.2),15,ph,2,pw,e=e,s=.6);bulbs((4.7,-1.6,4.0),(-5.0,5.0,4.2),15,ph,3,pw,e=e,s=.6);bulbs((-5.0,5.0,4.2),(5.0,5.0,4.2),13,ph,4,0,e=e,s=.4);flags((-4.7,-1.6,3.7),(-5.0,5.0,3.9),9,ph,1);flags((4.7,-1.6,3.7),(5.0,5.0,3.9),9,ph,3)
    # ลูกโป่งผูกเสาซ้าย บอร์ดสอยดาวขวา ลังน้ำแข็ง
    [balloon(-4.35+.22*math.cos(i*2.2)*(1+i*.10),-1.55+.10*math.sin(i*1.9),2.05+.21*i*.62,BC[i%6],ph,i*1.1,1.0) for i in range(9 if not day else 14)]
    starboard(4.35,-.55,1.05,9 if not day else 24,-24,.95,.9 if not day else .2);cyl(3.95,-2.2,0,.24,.42,mat('#3a78a0','gloss',rough=.4),r2=.29,seg=30);[box(3.95+.14*math.cos(i*2.4),-2.2+.14*math.sin(i*2.4),.36+.03*(i%3),.10,.10,.09,mat('#e8f6ff','glass'),.012,rot=(i*33,i*17,i*50)) for i in range(9)]
    # โล่คนดีบนโต๊ะเล็กหน้ากล้อง เด็กถือถาด พิธีกรบนเวที
    k=grp();cyl(0,0,.72,.42,.03,mat('#e8e0d0','fabric',var=.1),seg=40);cyl(0,0,0,.04,.72,mat('#5a5048','metal'),seg=12);gd=mat(GOLD,'metal',rough=.25)
    box(-.05,.05,.75,.20,.10,.035,mat('#4a2c1c','wood'),.006);mesh([(-.05+a*.10,.05,.785+b*.26) for a,b in((-1,.25),(-.95,.95),(0,1.05),(.95,.95),(1,.25),(0,-.02))],[(0,1,2,3,4,5)],gd);P=[(-.05+(R:=.05 if q%2==0 else .022)*math.sin(q*math.pi/5),.040,.93+R*math.cos(q*math.pi/5)) for q in range(10)];mesh([(-.05,.030,.93)]+P,[(0,1+q,1+(q+1)%10) for q in range(10)],mat('#fff0b0','metal',rough=.2));phat(.22,-.08,.75,BC[2],.9,20,0,0,2);glassr(-.28,-.14,.75,.7);box(.02,-.22,.751,.24,.17,.004,mat('#f4eede','fabric',var=.03),0,rot=(0,0,12));endgrp(k,(.95,-3.55,0),0)
    person(-1.0,-1.9,0,-28,.74,'#e8e0d0','#2c3444','#17110f',False,face=0,arm=2);person(.35,6.55,.62,180,1.0,'#b8c0cc','#2a2c34','#17110f',False,face=1,arm=1);person(1.05,-.1,0,30,.95,'#5a7a5a','#2a2a34','#17110f',True);person(-4.9,1.1,0,-60,.96,'#8a4a3e','#3a3230','#b8b4aa')
    if not day:bigrain(ph,46,6,-2,8,5.4,7,.22);lamp(-2,-7,5,85,'#7a8ae0',3,'AREA',look=(0,2,1));lamp(0,-2.6,3.4,40,'#ffc888',.6);[mist_card(-6+i*6+.4*math.sin(a2+i),8.6,.3,12,1.5,'#c8a0b8',.22,.5,seed=i) for i in range(3)];stars(90,60,16,40,60,5)
    else:lamp(-12,-4,7,3.2,'#ffbe84',.05,'SUN',look=(0,3,0));lamp(0,-7,6,120,'#ffd8b0',3,'AREA',look=(0,2,1))
LAMPS=[('l1',(0,-1.6,3.4)),('l2',(-2.6,0,3.5)),('l3',(2.6,0,3.5)),('stage',(0,5.4,3.3)),('board',(4.35,-.55,1.5)),('puddle',(0,-3.0,0))]
if __name__=='__main__':run2('u_pyard',build,(0,0,640,384),LAMPS,thr=6,feather=4)
