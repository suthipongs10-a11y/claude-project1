# ถนนกลางหมู่บ้านคืนปิดประตูน้ำ ปี 2548 มุมเดียวกับ u_muds: เรือนยังครบ ตะเกียงทุกบ้าน คนขนของขึ้นรถ ฝุ่นลูกรังแดง
from u_s21lib import *
from u_muds import CAM,LOOK,gz,village
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=27,sky=('#0b1230','#4a4470',1.0),exposure=1.3,seed=212);r=random.Random(48)
    terrain(-26,26,-9,46,.3,gz,mat('#7a5440','concrete',var=.35,scale=1.6,rough=.9));grass(1500,(-9,9),(-4,20),gz,('#4d6a3c','#3f5a34','#5e7a44'),(.08,.30),4,blades=8,phase=ph,amp=.04,keep=lambda x,y:abs(x)>2.2)
    village(0,1.0,False)
    ow=mat('#6a5038','wood',var=.35,scale=6);[box(x,y,-.2,.15,.15,h,ow,.02) for x,y,h in((-3.1,5.6,4.6),(3.4,12.4,4.6),(-3.4,19,4.4))]
    # รถกระบะบรรทุกของ คนยกหีบ เด็กหลับบนเข่ง หมา ตะเกียงบนพื้นและในมือ
    k=grp();p=mat('#a83a30','gloss',rough=.35,var=.2);dk=mat('#16181b','gloss',rough=.4);box(0,-1.2,.55,1.7,1.4,.62,p,.06);box(0,-1.0,1.15,1.55,1.0,.62,p,.08);box(0,-.47,1.25,1.3,.03,.42,mat('#2a3a44','gloss',rough=.1),0);box(0,1.0,.62,1.7,2.6,.10,p,.02);[box(q*.83,1.0,.70,.05,2.6,.42,p,.01) for q in(-1,1)];box(0,2.28,.70,1.7,.05,.42,p,.01)
    [cyl(q*.72,yy,.32,.32,.20,dk,rot=(0,90,0),seg=32) for q in(-1,1) for yy in(-1.3,1.4)];[box(q*.62,2.32,.80,.16,.03,.12,mat('#d82a20','emit',emit=2.2),.01) for q in(-1,1)]
    [box(r.uniform(-.5,.5),.1+i*.45,.72+(.35 if i%2 else 0),r.uniform(.4,.7),.42,.38,mat(c,'wood' if i%2 else 'fabric',var=.3),.03,rot=(0,0,r.uniform(-12,12))) for i,c in enumerate(('#8a6442','#b8a888','#5a7a8a','#7a5638','#c8a860'))];box(.1,.9,1.45,.9,1.5,.14,mat('#d8c8b0','fabric',var=.2),.06,rot=(8,3,6));endgrp(k,(-.15,6.4,0),186)
    b=.02*math.sin(a2);person(1.30,4.6,abs(b),20,.97,'#8a5a3a','#3a3028',arm=2);person(-1.6,3.9,0,-14,.9,'#c8a070','#5a3a4a','#17110f',True,arm=2);person(.9,1.7,0,200,1.0,'#e8e4d8','#3a3a44','#14100f',face=1,arm=1);person(-2.1,1.0,0,-28,.94,'#4a6a8a','#2a2c34','#b8b4aa');person(2.9,8.9,b*.5,160,.92,'#a85a6a','#4a3a4a','#17110f',True,face=1)
    box(1.35,5.0,.95,.62,.40,.34,mat('#6a4a30','wood',var=.3),.03)
    plamp(-1.15,-1.05,.02,.2,ph,70,1.35);plamp(.72,2.08,.95,.6,ph,34,.9);plamp(2.6,1.0,.03,.4,ph,44,1.1);plamp(-3.0,6.0,.05,.8,ph,40,1.1);plamp(2.7,8.6,.6,.1,ph,30,1.0)
    [box(x,y,0,.42,.30,.26,mat(c,'wood',var=.3),.02,rot=(0,0,q)) for x,y,c,q in((-1.8,-.4,'#8a6442',20),(-2.2,-.7,'#6a4a30',-12),(2.2,.2,'#a87a4a',8))];[cyl(x,y,0,.15,.30,mat('#8a5236','wall',var=.2),r2=.10,seg=24) for x,y in((3.0,-.4),(3.3,.0))]
    [tube([(2.2+q*.2,-.35,.30),(2.2+q*.2,-.32,.02)],.02,ow) for q in(0,1)]
    [mist_card(-4+i*3+.4*math.sin(a2+i),1.5+i*3,.6,9,1.1,'#ffb080',.22,.7,seed=i) for i in range(4)]
    dhotel(9.5,40,5.2,-14,.62,False,2.6,1);[tree(x,y,h,1.6,int(x*3)+40,gz(x,y)) for x,y,h in((-13,30,5),(-9,36,5.5),(1.5,39,4.6),(16.5,36,5.6),(20,31,6),(-17,34,6),(-8.5,5,4.2),(9.5,6.5,4.6))];hills(False);stars(170,120,14,60,100,48)
    lamp(-9,10,10,1.0,'#8aa4ec',0,'SUN',look=(1,2,0));lamp(-3,-7,4,70,'#6a70c8',3,'AREA',look=(0,2,1));lamp(.3,2.0,3.5,60,'#ffa860',2,'AREA',look=(0,4,0))
LAMPS=[('l0',(-1.15,-1.05,.3)),('l2',(2.6,1.0,.25)),('hotel',(9.5,38,8))]
if __name__=='__main__':run2('u_muds48',build,(0,0,640,384),LAMPS,thr=6,feather=4)
