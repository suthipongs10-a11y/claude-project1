# บ้านเด็กของครูวันกลางดึก: ที่นอนเล็กเรียงกัน เด็กหลับ ไฟดวงจันทร์ โมบายหมุน ชั้นนมกับขวด กรอบรูปเหนือที่นอน หน้าต่างฝน
from u_s27lib import *
CAM=(.0,-3.35,1.95);LOOK=(.0,1.1,.86)
def moonlamp(x,y,z,s=1.0,e=6):
    k=grp();m=mat('#ffe6a8','emit',emit=e);P=[(.17*math.cos(a),0,.17*math.sin(a)) for a in[math.radians(70+i*220/24) for i in range(25)]]+[(.055+.125*math.cos(a),0,.02+.135*math.sin(a)) for a in[math.radians(282-i*204/24) for i in range(25)]];n=len(P);mesh([(a,-.02,b) for a,_,b in P]+[(a,.02,b) for a,_,b in P],[tuple(range(n)),tuple(reversed(range(n,2*n)))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],m);endgrp(k,(x,y,z),0,s)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=26,sky=('#0b1230','#2a2f58',.6),exposure=1.65,seed=707);r=random.Random(3);wl=mat('#8a9aa8','wall',var=.14,scale=2);lo=mat('#c8a878','wall',var=.12);wd=mat('#a87848','wood',rough=.42,var=.25);wh=mat('#ece6d8','wood',rough=.4,var=.08);X=2.8
    planks(-X,X,-4,2.6,('#a07848','#94703f','#ac8452'),.18,rough=.3);wall(2.5,-X,X,0,2.9,wl,holes=[(1.10,1.10,2.20,2.05)]);box(0,2.47,0,5.6,.04,.80,lo,0);box(0,2.45,.80,5.6,.05,.04,wh,0);[box(q*(X+.05),-.6,0,.1,6.4,2.9,wl,0) for q in(-1,1)];box(0,-.6,2.9,5.6,6.4,.06,mat('#5a6470','wall',var=.1),0)
    for i in range(18):x=-2.6+i*.31;z=2.60+.05*math.sin(i*1.9);ball(x,2.46,z,.020+.008*(i%3),mat('#ffe8b0','emit',emit=.9 if (i+int(ph*8))%5 else 2.4),(1,.3,1))
    frame(1.65,2.48,1.10,1.10,.95,wh,.06,2,1,.12);q=random.Random(5);m=mat('#a8c0ec','emit',emit=.7)
    for i in range(24):x=q.uniform(1.1,2.2);z=2.05-.95*((q.random()+ph*q.choice((1,2)))%1);tube([(x,2.75,z),(x-.01,2.75,z+.14)],.004,m)
    box(2,7,0,8,.1,5,mat('#1a2244','emit',emit=.45),0);[curtain(a,b,2.40,.95,2.15,mat('#e8c878','fabric',var=.12),5,ph,.035,a) for a,b in((.92,1.22),(2.08,2.38))]
    # ที่นอนสองแถว สิบเอ็ดใบ ใบเล็กสุดหน้าขวา ข้างบนกรอบรูป
    for i in range(6):x=-2.28+i*.70;kidbed(x,1.72,i,0,ph)
    for i in range(4):x=-1.95+i*.80;kidbed(x,.12,i+6,(-3,2,-2,3)[i],ph)
    kidbed(1.42,.02,10,-8,ph,1,.80)
    for i in range(6):
        x=-2.28+i*.70;z=1.22+.03*(i%2)
        if x>.95:continue
        box(x,2.455,z,.24,.03,.30,wd,.006);box(x,2.437,z+.025,.19,.006,.25,mat(('#7ab0c8','#e8c890','#a8c89a','#e8a8a0','#b8a8d8','#e8d8a0')[i],'gloss',rough=.3),0);ball(x,2.431,z+.165,.034,mat('#c89470','wall'),(1,.15,1.1));ball(x,2.432,z+.185,.036,mat('#17110f','fabric'),(1,.12,.8));box(x,2.431,z+.025,.10,.004,.085,mat(BC[i],'fabric'),.02)
    # ชั้นขวา นมกระป๋อง ขวดนม ผ้าอ้อม ตุ๊กตา ผนังขวามีกรอบใบเดียวที่ไม่ใช่รูป
    k=grp();[box(q*.52,0,0,.04,.34,1.30,wh,.006) for q in(-1,1)];[box(0,0,.05+j*.40,1.02,.34,.03,wh,.004) for j in range(4)]
    for i in range(4):cyl(-.38+i*.17,-.02,1.28,.062,.15,mat(('#e8c23a','#e8c23a','#4a8ac8','#e8c23a')[i],'gloss',rough=.25,var=.05),seg=28);ring(-.38+i*.17,-.02,1.43,.062,.004,mat('#c8ccd0','metal'),rot=(0,0,0));box(-.38+i*.17,-.083,1.32,.062,.004,.06,mat('#f4eee0','fabric'),.002)
    for i in range(3):cyl(.32+i*.075,-.05,1.28,.026,.10,mat('#e8f0f4','glass') if i==1 else mat('#f0f4f4','gloss',rough=.2),seg=20);cyl(.32+i*.075,-.05,1.28,.024,.05 if i==1 else .085,mat('#f8f4e8','gloss'),seg=18);cyl(.32+i*.075,-.05,1.38,.028,.022,mat(('#5aa0c8','#e88a9a','#8ac09a')[i],'gloss'),seg=20);ball(.32+i*.075,-.05,1.412,.012,mat('#e8c8a0','gloss'),(1,1,1.6))
    pile(-.22,0,.88,6,.36,.26,.045,('#f0ece0','#cfe0e8','#f0d8d8'),2,.01,3);pile(.24,0,.88,4,.32,.26,.045,('#f0ece0','#e8e0c0'),4,.01,3);books(-.48,.10,0,.48,.26,.22,8,.02);ball(.30,-.02,.58,.09,mat('#c88a4a','fabric',var=.2));ball(.30,-.05,.71,.065,mat('#c88a4a','fabric',var=.2));[ball(.30+w*.05,-.04,.765,.024,mat('#a86a34','fabric')) for w in(-1,1)];[ball(.30+w*.022,-.108,.72,.007,mat('#14100e','gloss')) for w in(-1,1)];box(-.20,0,.08,.46,.28,.24,mat('#5aa0c8','gloss',rough=.4),.02);box(.28,0,.08,.36,.28,.24,mat('#e8a040','gloss',rough=.4),.02);endgrp(k,(2.42,1.05,0),-68)
    # ไฟดวงจันทร์ โมบาย เก้าอี้โยก รองเท้าเล็กเรียง หมอนตุ๊กตา
    moonlamp(-1.05,2.40,2.02,1.35,1.7+.2*math.sin(a2));lamp(-1.05,1.55,2.10,30,'#ffdc9a',.18);mx,my=.10,.95;tube([(mx,my,2.9),(mx,my,2.30)],.004,wh)
    for i in range(6):a=a2/6+i*math.tau/6;px_,py_=mx+.30*math.cos(a),my+.30*math.sin(a);tube([(mx,my,2.32),(px_,py_,2.30)],.006,wd);z=2.06-.05*(i%2);tube([(px_,py_,2.30),(px_,py_,z)],.0022,wh);(ball(px_,py_,z,.040,mat(BC[i],'fabric',var=.1)) if i%2 else mesh([(px_+(R:=.055 if u%2==0 else .024)*math.sin(u*math.pi/5),py_,z+R*math.cos(u*math.pi/5)) for u in range(10)],[tuple(range(10))],mat('#ffd860','gloss',emit=.5)))
    for i in range(9):[box(-1.75+i*.27+u*.055,-1.15+.02*(i%2),0,.042,.10,.030,mat(BC[(i*2)%6],'gloss',rough=.5),.014) for u in(-1,1)] if i!=4 else 0
    rug=mat('#c86a6a','fabric',var=.2,scale=10);cyl(.0,-.86,.0,.0001,.0001,rug) if 0 else None;lamp(1.8,3.3,2.0,26,'#7f9ce8',.5,'SPOT',look=(.4,-.2,.2),spot=60);lamp(0,-2.6,2.5,22,'#7a94d8',1.8,'AREA',look=(0,1,.4));motes(ph,16,-1.6,1.4,.2,1.8,.9,2.2,'#ffe8b8',1.0)
LAMPS=[('moon',(-1.05,2.4,2.02)),('mobile',(.1,.95,2.1)),('win',(1.65,2.5,1.55)),('shelf',(2.3,1.0,1.35)),('bed11',(1.42,.02,.3))]
if __name__=='__main__':run2('u_bnurse',build,(0,0,640,384),LAMPS,thr=6,feather=4)
