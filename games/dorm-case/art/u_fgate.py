# ป้อมยามหน้าโรงพยาบาลเก่ากับสะพานไม้: ฝนตก น้ำป่าไหลใต้สะพาน ไฟในป้อมสีส้ม โคมหน้าประตูเหล็กแกว่ง ป้ายโรงพยาบาลเก่าไม่มีตัวหนังสือ ต้นสนกับหมอก
from u_s34lib import *
from u_s24lib import bigrain
from u_f2lib import dog,wet
CAM=(-.6,-4.6,1.95);LOOK=(.35,3.0,1.35)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=25,sky=('#0b1630','#34465c',.7) if not day else ('#8ab4d0','#f0e4cc',1.0),exposure=1.15 if not day else .35,seed=1008);r=random.Random(9);gm=mat('#33392e' if not day else '#6a7048','concrete',var=.4,scale=.8)
    terrain(-16,16,-5,3.6,.4,lambda x,y:.02+.05*fbm(x,y,.5,3)+.12*max(0,abs(x)-3.4),gm);terrain(-16,16,7.4,30,.6,lambda x,y:.1+.25*fbm(x,y,.3,5)+.10*max(0,y-10)+.22*max(0,abs(x)-3),gm);box(0,5.4,-1.1,32,4.6,.02,water_mat('#6a5a40' if day else '#2a2c28',.10,.30,1.9,ph,stretch=(2.4,.8,1)),0)
    for i in range(16):t=(ph+i/16)%1;x=-9+18*((i*.37+ph)%1);mist_card(x,4.2+(i%4)*.7,-1.0,1.2,.12,'#d8d4c4',.5*math.sin(math.pi*((i*.37+ph)%1)),.6,seed=i,scale=1.5)
    # สะพานไม้ ราว เชือก
    wd=mat('#5e4632','wood',rough=.45,var=.4);[box(.8,2.9+i*.25,.02,2.7,.21,.08,mat(('#5e4632','#6e523a','#523c2a')[i%3],'wood',rough=.35,var=.35),.008) for i in range(20)]
    for q in(-1,1):[box(.8+q*1.32,3.0+i*1.15,-.6,.11,.11,1.65,wd,.01) for i in range(5)];[tube([(.8+q*1.32,2.9,z),(.8+q*1.32,7.8,z)],.032,wd) for z in(.55,.98)]
    # ป้อมยามซ้าย ไฟส้ม หน้าต่างบานเกล็ด ม้านั่ง วิทยุ
    x,y=-2.35,1.9;pm=mat('#a8ac98' if not day else '#c8c8b0','concrete',var=.35,scale=2);box(x,y+.8,0,1.9,.10,2.35,pm,.01);[box(x+q*.95,y,0,.10,1.7,2.35,pm,.01) for q in(-1,1)];box(x,y-.8,0,1.9,.10,.95,pm,.01);[box(x+q*.88,y-.8,.95,.14,.10,1.4,pm,.01) for q in(-1,1)];box(x,y-.8,2.05,1.9,.10,.3,pm,.01);box(x,y-.88,.93,1.75,.24,.05,wd,.008)
    rf=mat('#7a3a2c','metal',rough=.5,var=.4);mesh([(x-1.25,y-1.25,2.30),(x+1.25,y-1.25,2.30),(x+1.25,y+1.1,2.30),(x-1.25,y+1.1,2.30),(x,y-.1,3.0)],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],rf);box(x,y-.05,2.27,2.5,2.35,.05,wd,.006);hanging(x,y,2.27,.42,46,'#ffb860',.12*math.sin(a2),'#2a3a3a',.05,14);box(x-.45,y+.6,1.1,.5,.2,.32,mat('#8a5a34','wood',rough=.3),.02);cyl(x-.55,y+.49,1.27,.07,.012,mat('#2a2420','fabric'),rot=(90,0,0),seg=22);ball(x-.32,y+.49,1.30,.02,mat('#ffb040','emit',emit=6));clock  # ไม่มีนาฬิกาที่อ่านได้
    sitter(x+.38,y+.05,4,ph,-6,.60,-10+8*math.sin(a2),0,0,True,'none',False,'#4a5a4a');box(x+.38,y+.12,0,.5,.45,.60,wd,.01)
    # เสาประตูกับประตูเหล็กเปิด โคม ป้ายเปล่า
    for q in(-1,1):
        px_=.8+q*1.75;box(px_,2.55,0,.46,.46,2.5,mat('#8a8c7c' if not day else '#b8b4a0','concrete',var=.4,scale=2),.02);box(px_,2.55,2.5,.60,.60,.12,pm,.02);s=.10*math.sin(a2+q);tube([(px_,2.25,2.42),(px_+s*.3,2.20,2.18)],.01,mat('#1a1c1e','metal'));ball(px_+s*.3,2.20,2.09,.085,mat('#ffd8a0','emit',emit=9));lamp(px_+s*.3,2.0,2.05,26,'#ffc884',.15)
        g=grp();ir=mat('#23282a','metal',rough=.5,var=.4);[tube([(q*.0-q*i*.17,0,.12),(q*.0-q*i*.17,0,1.9+.2*math.sin(i/9*math.pi))],.015,ir) for i in range(10)];[tube([(0,0,z),(-q*1.53,0,z)],.02,ir) for z in(.22,1.0,1.75)];endgrp(g,(px_-q*.22,2.60,0),q*64)
    k=grp();box(0,0,0,1.9,.08,.62,mat('#4a6a60','wood',var=.4),.01);[box(-.62+i*.31,-.05,.18+.03*(i%2),.17,.01,.24,mat('#8a9a88','wall',var=.4),.004) for i in range(5)];e=endgrp(k,(3.75,1.9,.75),-14);e.rotation_euler[1]=math.radians(5);[box(xx,1.95,0,.09,.09,.95,wd,.006) for xx in(3.1,4.4)]
    # ต้นสน พุ่ม หญ้า หมา
    for i in range(18):xx=r.uniform(-13,13);yy=r.uniform(8,20);o=pine(r.uniform(5,8.5),r.uniform(1.2,1.9),i,n=500);o.location=(xx if abs(xx-.8)>2.2 else xx+4,yy,.4+.22*max(0,abs(xx)-3)*.6)
    dog(-.75,1.05,.03,150,'#b88a5a',.9,True,.4*math.sin(a2*2));grass(140,(-6,6),(-1.2,3.2),lambda xx,yy:.03,h=(.08,.24),seed=3,phase=ph,amp=.03,keep=lambda xx,yy:abs(xx-.8)>1.35 and not(-3.5<xx<-1.2 and yy>.6))
    [mesh([(xx+math.cos(a)*rx,yy+math.sin(a)*rx*.5,.075) for a in[i*math.tau/20 for i in range(20)]],[tuple(range(20))],water_mat('#141c22' if not day else '#8a9498',.12,.02,4,ph)) for xx,yy,rx in((.3,-.6,.62),(1.5,.8,.5),(-1.2,-1.6,.55))]
    if not day:bigrain(ph,130,6,-2.5,8,5,3,.42);[mist_card(-2+i*3.0,9.5+i,1.2,7,1.8,'#7a90ac',.38,.35,seed=i,scale=.35) for i in range(3)];lamp(0,-4,4,34,'#90a8e0',2,'AREA',look=(0,3,.5));lamp(3,12,7,300,'#7a98d8',3,'AREA',look=(0,5,0))
    else:[mist_card(-2+i*3.0,9.5+i,1.4,7,2.0,'#f0ece0',.40,.8,seed=i,scale=.35) for i in range(3)];lamp(6,-3,9,4,'#ffe8c4',.1,'SUN',look=(-1,5,0))
LAMPS=[('hut',(-2.35,1.9,1.8)),('g1',(-.95,2.2,2.09)),('g2',(2.55,2.2,2.09)),('river',(.8,5.4,-1)),('far',(0,10,1.5))]
if __name__=='__main__':run2('u_fgate',build,(0,0,640,384),LAMPS,thr=6,feather=4)
