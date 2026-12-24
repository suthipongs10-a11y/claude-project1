# บ้านไม้ปลายซอยตอนดึก: เรือนเสาสูงหลังเดียว บันไดชัน แสงทีวีวูบในห้อง แมวบนขั้นบันได ตุ่มน้ำ ราวผ้า ต้นไม้ ทางเดินเปียก
from u_s29lib import *
CAM=(1.0,-9.6,1.70);LOOK=(.0,1.0,2.15)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=31,sky=('#081028','#2c3466',.8),exposure=1.65,seed=911);r=random.Random(4);wet(-9,9,-8,3,ph,((1.5,-3.4,.9,.35),(-2.2,-2.6,.6,.25)),seed=4,asp='#4a4640',rough=.22)
    sthouse(.1,1.2,-9,0,.42,7,1.22);tv=.55+.45*math.sin(a2*2+.8)*math.cos(a2*3);wd=mat('#6a4a30','wood',rough=.5,var=.35)
    lamp(.95,-.9,2.75,round(30*(.6+.4*tv),1),'#7ab0ff',.4);lamp(-1.2,-1.6,3.3,34,'#ffb468',.12);k=grp();cyl(0,0,0,.05,.05,mat('#c8ccd0','metal'));ball(0,0,-.04,.055,mat('#ffe0a0','emit',emit=14));endgrp(k,(-1.2,-1.25,3.45),0)
    # ฉากหลัง: ต้นไม้ รั้วสังกะสี บ้านไกล
    for x,y,h,rr,sd in((-4.4,4.5,5.6,1.7,2),(4.9,5.0,6.2,1.9,5),(3.2,7.0,5.0,1.6,8)):tree(x,y,h,rr,sd)
    zn=mat('#6a767c','metal',rough=.5,var=.4,scale=6);[box(-8+i*.42,4.2+.1*(i%2),0,.40,.03,1.7+.12*math.sin(i*1.7),zn,0,rot=(0,r.uniform(-2,2),0)) for i in range(40)];[box(x,9,z,.5,.05,.6,mat('#ffc573','emit',emit=1.5),0) for x,z in((-5.6,2.2),(-6.6,2.6),(6.2,3.0))]
    # ตุ่มน้ำ ขัน รองเท้าแตะ กระถาง
    jr=mat('#7a4a30','gloss',rough=.35,var=.3);dk=mat('#17181c','gloss',rough=.4)
    for x,y,s in((2.75,-1.6,1.0),(3.45,-1.25,.86)):loft([(0,0,0,.20*s,.20*s,0,0,0),(.18*s,0,0,.34*s,.34*s,0,0,0),(.45*s,0,0,.36*s,.36*s,0,0,0),(.66*s,0,0,.25*s,.25*s,0,0,0),(.72*s,0,0,.27*s,.27*s,0,0,0)],jr,40);bpy.data.objects[-1].location=(x,y,0);cyl(x,y,.72*s,.29*s,.03,mat('#a8b0b4','metal',rough=.35),seg=36)
    k=grp();cyl(0,0,0,.07,.07,mat('#e87a9a','gloss',rough=.3),r2=.095,seg=26);endgrp(k,(2.75,-1.6,.75),0);[slippers(-.75+i*.34,-3.05+.06*i,c,8*i-6,0) for i,c in enumerate(('#3a6a9a','#c8503a'))]
    [plant(x,y,0,s,i,c) for i,(x,y,s,c) in enumerate(((-2.7,-1.5,1.5,'#a8562f'),(-3.3,-1.1,1.2,'#8a8a84'),(1.95,-2.0,1.0,'#a8562f'),(4.2,-1.8,1.4,'#6a7a8a')))]
    # ราวผ้าใต้ถุน แมวส้มบนขั้นบันได หลอดไฟใต้ชายคา
    tube(sag((-4.4,-.2,2.3),(-2.35,.1,2.35),.12,12),.008,dk);[tube([(x,-.2,0),(x,-.2,2.4)],.03,wd) for x in(-4.4,)];[cloth(-4.05+i*.52,-.18,2.22,.40,.62,mat(c,'fabric',var=.12,scale=9),ph,.10,1.3,i) for i,c in enumerate(('#c8b48a','#7a9ab8','#c87a6a'))]
    cat(1.55,-1.35,1.985,'#e0a860',10,ph,.95)
    [mist_card(-3+i*2.6+.12*math.sin(a2+i),2.6+i*.4,.3,4.2,1.2,'#8a9ad0',.12,.5,seed=i,scale=.4) for i in range(3)];lamp(4.5,-5,5,130,'#8aa4f0',2.0,'AREA',look=(0,1,1.5));lamp(-4.5,-5,3.4,60,'#ffb080',1.4,'AREA',look=(-.5,0,1));[ball(r.uniform(-7,7),18,r.uniform(7,12),.022,mat('#e8eeff','emit',emit=3)) for i in range(26)]
    for i in range(7):t=(ph+i/7)%1;ball(-3+i*.9+.2*math.sin(a2+i*2),-.8-.3*(i%3),.7+.35*math.sin(a2+i),.014,mat('#d8ff90','emit',emit=round(9*max(0,math.sin(math.tau*t)),2)+.1))
LAMPS=[('bulb',(-1.2,-1.25,3.4)),('tv',(.95,-.8,2.7)),('cat',(1.55,-1.35,2.1)),('jar',(2.75,-1.6,.7)),('win',(-5.6,9,2.5)),('cloth',(-3.5,-.2,2.0))]
if __name__=='__main__':run2('u_zold',build,(0,0,640,384),LAMPS,thr=6,feather=4)
