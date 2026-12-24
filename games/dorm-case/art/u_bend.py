# โค้งสะพานคืนฝน: ราวกันโคลง ดอกไม้ผูกราว ไฟถนนส้ม ถนนเปียก แม่น้ำ ป้ายโค้ง (ไม่มีรถล้ม ไม่มีคน)
from u_s17lib import *
CAM=(-.6,-5.6,1.75);LOOK=(.3,3.5,1.35)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=27,sky=('#070d22','#2a3458',.9),exposure=1.35,seed=179);r=random.Random(9)
    st=mat('#a8b0b2','metal',rough=.32,var=.2);co=mat('#7c7a74','concrete',var=.3);yl=mat('#e8b83a','gloss',rough=.4,var=.08)
    wet(-12,12,-7,26,ph,(),False,'#2c313a',3,.16);C=lambda t:(2.9-.020*(t-2)**2 if t>2 else 2.9,t)
    # เส้นจราจร โค้งไปซ้าย
    for i in range(14):t=-4+i*1.9;x,y=C(t);x2,y2=C(t+1.0);mesh([(x-2.95,y,.012),(x-2.83,y,.012),(x2-2.83,y2,.012),(x2-2.95,y2,.012)],[(0,1,2,3)],mat('#e8e0c8','gloss',rough=.5,var=.15))
    # ขอบทาง ราวเหล็กลูกฟูก เสา หมุดสะท้อนแสง
    pts=[C(-5+i*.6) for i in range(46)]
    for h,rad in((.62,.055),(.74,.055),(.50,.030)):tube([(x,y,h) for x,y in pts],rad,st)
    for i,(x,y) in enumerate(pts):
        if i%3==0:box(x+.05,y,0,.10,.10,.80,co,.01);box(x-.065,y,.60,.015,.07,.07,mat('#ff5a3a' if i%2 else '#ffd060','emit',emit=3.0 if (i+int(ph*8))%8<5 else 1.2),0)
    tube([(x-.35,y,.02) for x,y in pts],.05,mat('#d8d2c4','concrete',var=.15))
    # ป้ายโค้งสามแผ่น
    for t in(6.5,9.5,12.5):
        x,y=C(t);x+=.45;tube([(x,y,0),(x,y,1.7)],.035,st);box(x,y-.05,1.15,.62,.03,.62,yl,.01,rot=(0,0,12));mesh([(x+.16,y-.08,1.24),(x+.02,y-.08,1.24),(x-.17,y-.08,1.46),(x+.02,y-.08,1.68),(x+.16,y-.08,1.68),(x-.03,y-.08,1.46)],[(0,1,2,5),(5,2,3,4)],mat('#1a1614','gloss'))
    # ดอกไม้ผูกราว ผ้าสามสี เทียนในแก้ว (ระลึกถึงคน ไม่บอกเวลา)
    fx,fy=C(.4);k=grp();[tube([(q*.022,0,-.20),(q*.050,-.03,.10)],.007,mat('#4a7a3a','fabric')) for q in range(-4,5)];[ball(.075*math.cos(i*1.1)*(.4+.6*(i%3)/2),-.05+.02*(i%2),.14+.065*math.sin(i*1.1),.046,mat(['#f4eee4','#f0b84a','#f4eee4','#e88a9a'][i%4],'fabric',var=.2,scale=16)) for i in range(13)];cyl(0,-.015,-.04,.045,.05,mat('#c8504a','fabric'),r2=.05,seg=20);endgrp(k,(fx-.12,fy-.05,.66),-64)
    for i,c in enumerate(('#e85a8a','#f0d850','#5ac088')):cloth(fx-.10,fy+.42+i*.11,.80,.10,.52,mat(c,'fabric',var=.08),(ph+i*.12)%1,.10,1,i)
    for i in range(3):x,y=fx-.62-.05*i,fy-.25+i*.24;cyl(x,y,.02,.045,.11,mat('#d8c8a0','glass',rough=.1),seg=22);ball(x+.006*math.sin(a2*2+i),y,.10,.016,mat('#ffb040','emit',emit=30),(1,1,1.9));lamp(x-.05,y-.05,.16,3.2+.7*math.sin(a2*2+i*2),'#ffa850',.04)
    # ไฟถนนส้ม แม่น้ำ ฝั่งตรงข้าม แสงสะท้อน
    post(3.55,4.6,4.7,190,1,1.0,'#ff9a3a',face=-1);post(1.9,13.5,4.7,190,1,1.0,'#ff9a3a',face=-1)
    pl=plane(15,14,-1.4,18,44,water_mat('#0a1626',.05,.12,1.2,ph),(0,0,0)) if False else None
    for i in range(26):x=5+i*.75;bh=r.uniform(.4,2.0);box(x,24+r.uniform(0,3),-.4,.7,.4,bh+.4,mat('#141c36','emit',emit=.35),0);[box(x+r.uniform(-.25,.25),23.7,r.uniform(.1,bh),.09,.02,.10,mat(r.choice(['#ffc573','#ffe0a0','#9fd0ff']),'emit',emit=2.4),0) for _ in range(3)]
    [mist_card(5+i*2.0+.4*math.sin(a2+i),9+i*2.5,.5,9,1.6,'#7f92c0',.34,.55,seed=i) for i in range(4)];[tree(x,y,h,1.4,int(x)+20,-.2) for x,y,h in((-6.5,9,3.6),(-8.0,13,4.0),(-5.2,17,3.6),(-9.0,6,4.2))]
    drizzle(430,ph,(-5,6),(-3.6,12),5.0,2,.55,.10,.0040)
    for i in range(30):q=(ph+r.random())%1;x,y=r.uniform(-4,2.6),r.uniform(-3.4,4);ring(x,y,.016,.03+.10*q,.0035,mat('#c8d8ff','emit',emit=round(.9*(1-q),2)),rot=(0,0,0))
    lamp(-5,-5,4,46,'#6f8cff',2,'AREA',look=(0,2,.4))
LAMPS=[('p1',(2.5,4.6,4.6)),('p2',(.9,13.5,4.6)),('cand',(2.2,.2,.12)),('flow',(2.7,.4,.75))]
if __name__=='__main__':run2('u_bend',build,(0,0,640,384),LAMPS,thr=6,feather=4)
