# ครัวดึกชั้นล่าง: หม้อข้าวต้มใบใหญ่เดือดบนเตาไฟฟ้าน้ำเงิน ไอพวยพุ่ง พัดลมดูดอากาศหมุน ชามสองกอง ทัพพีแขวนแกว่ง ไข่ ขิง ต้นหอม
from u_s17lib import *
CAM=(.06,-2.75,1.62);LOOK=(.0,.9,1.24)
def bowl(x,y,z,c='#eef0ea',r=.085,rim='#3f7fa8'):
    cyl(x,y,z,r*.5,.012,mat(c,'gloss',rough=.2,var=.03),seg=30);cyl(x,y,z+.010,r*.52,r*.62,mat(c,'gloss',rough=.2,var=.03),r2=r,seg=36);ring(x,y,z+.010+r*.62,r*.99,.0045,mat(rim,'gloss'),rot=(0,0,0))
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=27,sky=NIGHT,exposure=1.3,seed=183);r=random.Random(8)
    st=mat('#a8b2b4','metal',rough=.24,var=.14);s2=mat('#7f8a8c','metal',rough=.34,var=.2);dk=mat('#1a1816','gloss',rough=.4,var=.06);wd=mat('#9a6a42','wood',rough=.45,var=.25);wl=mat('#7a6a52','wall',var=.16);X=2.7;Y=1.7
    tiles(-3,3,-5,2,.36,('#8a4a34','#7c4230','#96523a'),'#33221a',rough=.3,seed=5);wall(Y,-X,X,0,2.75,wl,holes=[(-1.98,1.92,-1.32,2.52)]);[box(s*(X+.05),-1.2,0,.1,6,2.75,wl,0) for s in(-1,1)];box(0,-1.2,2.75,6,6.4,.08,mat('#3a3026','wall'),0)
    # กระเบื้องครัวหลังเตา
    for i in range(36):
        for j in range(6):box(-2.62+i*.150,Y-.01,.92+j*.15,.144,.02,.144,mat(['#d8e0d4','#ccd6ca','#e0e6da','#7fb0a0'][3 if (i*7+j*5)%19==0 else (i+j*2)%3],'tile',rough=.16,var=.06),.004)
    # พัดลมดูดอากาศ
    fx=-1.65;fz=2.22;box(fx,Y+.6,1.5,1.4,.04,1.5,mat('#16244a','emit',emit=.5),0);[box(fx+s*.33,Y-.03,1.90,.05,.10,.64,s2,.004) for s in(-1,1)];[box(fx,Y-.03,z,.70,.10,.05,s2,.004) for z in(1.90,2.49)]
    for i in range(5):t=a2*1+i*math.tau/5;box(fx+.13*math.cos(t),Y,fz+.13*math.sin(t)-.055,.23,.014,.11,s2,.012,rot=(22,-math.degrees(t),0))
    cyl(fx,Y-.03,fz,.055,.08,dk,rot=(90,0,0),seg=20);[ring(fx,Y-.09,fz,.08+.07*i,.004,st) for i in range(4)]
    # เคาน์เตอร์สเตนเลสยาว เตาสองหัว ไฟน้ำเงิน
    box(0,Y-.36,0,5.2,.66,.84,s2,.012);box(0,Y-.37,.84,5.3,.74,.05,st,.010);[box(-2.2+i*.74,Y-.705,.10,.68,.02,.66,mat('#94a0a2','metal',rough=.3,var=.12),.008) for i in range(7)];[tube([(-2.35+i*.74,Y-.735,.68),(-2.05+i*.74,Y-.735,.68)],.010,st) for i in range(7)]
    bx=-.55;by=Y-.40;box(bx+.32,by,.89,1.65,.56,.07,dk,.012)
    for q,(x,R) in enumerate(((bx,.24),(bx+.78,.15))):
        ring(x,by,.985,R*.8,.012,s2,rot=(0,0,0));[tube([(x+R*.35*math.cos(i*math.tau/6),by+R*.35*math.sin(i*math.tau/6),1.0),(x+R*1.05*math.cos(i*math.tau/6),by+R*1.05*math.sin(i*math.tau/6),1.0)],.010,s2) for i in range(6)]
        for i in range(22):t=i*math.tau/22;h=.030+.014*math.sin(a2*2+i*2.3+q);ball(x+R*.72*math.cos(t),by+R*.72*math.sin(t),.985,.011,mat('#4a9cff','emit',emit=9),(1,1,h/.011));i%3==0 and ball(x+R*.72*math.cos(t),by+R*.72*math.sin(t),.985+h*.9,.006,mat('#ffb060','emit',emit=8),(1,1,1.8))
        lamp(x,by-R*1.1,1.0,3.4,'#5aa4ff',.12);cyl(x,by-.295,.925,.026,.03,st,rot=(90,0,0),seg=18)
    # หม้อใหญ่ ข้าวต้มเดือด ทัพพี ไอ
    pz=1.01;cyl(bx,by,pz,.235,.36,st,r2=.245,seg=48,bev=.01);ring(bx,by,pz+.365,.245,.012,st,rot=(0,0,0));[tube([(bx+s*.245,by-.05,pz+.26),(bx+s*.30,by-.05,pz+.27),(bx+s*.30,by+.05,pz+.27),(bx+s*.245,by+.05,pz+.26)],.010,s2) for s in(-1,1)];cyl(bx,by,pz+.30,.232,.02,mat('#f2ead4','gloss',rough=.25,var=.10,scale=12),seg=48)
    for i in range(14):q=(ph+i*.37)%1;t=i*2.4;R=.20*math.sqrt((i+.5)/14);ball(bx+R*math.cos(t),by+R*math.sin(t),pz+.318,.024*q+.004,mat('#fbf6e8','gloss',rough=.1),(1,1,.7*(1-q*.5)))
    tube([(bx+.10,by-.04,pz+.33),(bx+.20,by-.12,pz+.52),(bx+.27,by-.18,pz+.72)],.009,st)
    for i in range(10):q=(ph+i/10)%1;mist_card(bx+.10*math.sin(i*2.3+a2)-.25*q,by-.1-.04*i%3*.1,pz+.52+q*.95,.42+.55*q,.50+.2*q,'#fff6ea',.95*math.sin(min(1,q*1.6+.12)*math.pi)+.02,1.0,seed=i,scale=2.2,side=True)
    cyl(bx+.78,by,1.01,.14,.17,mat('#b8503a','gloss',rough=.3,var=.08),r2=.15,seg=36,bev=.01);cyl(bx+.78,by,1.18,.155,.02,mat('#a84632','gloss',rough=.3),seg=36);ball(bx+.78,by,1.215,.022,dk);[ball(bx+.92+.02*math.sin(a2+i),by-.08,1.24+.06*i+.06*ph,.018+.006*i,mat('#f4ead8','emit',emit=round(.18-.035*i,2)),(1,.4,1.5)) for i in range(4)]
    # ปล่องดูดควัน โคมในปล่อง
    hx_=bx+.30;mesh([(hx_-.95,by-.36,1.98),(hx_+.95,by-.36,1.98),(hx_+.95,Y,1.98),(hx_-.95,Y,1.98),(hx_-.42,by-.02,2.42),(hx_+.42,by-.02,2.42),(hx_+.42,Y,2.42),(hx_-.42,Y,2.42)],[(0,1,5,4),(1,2,6,5),(3,0,4,7),(4,5,6,7)],st);box(hx_,by-.36,1.93,1.92,.03,.07,st,.004);box(hx_,Y-.2,2.42,.84,.4,.4,st,.004);[ball(hx_+q,by-.05,2.02,.040,mat('#ffe0a8','emit',emit=22)) for q in(-.45,.45)];[lamp(hx_+q,by-.12,1.94,17,'#ffca86',.10) for q in(-.45,.45)]
    # ราวแขวนทัพพี ตะหลิว กระชอน แกว่งเบา
    ry=by-.40;tube([(hx_-.9,ry,1.90),(hx_+.9,ry,1.90)],.009,st)
    for i in range(6):
        x=hx_-.78+i*.30+.0;sw=.022*math.sin(a2+i*1.3);tube([(x,ry,1.90),(x+sw,ry,1.66)],.007,st if i%2 else wd)
        if i%3==0:ball(x+sw*1.2,ry,1.63,.045,st,(1,1,.55))
        elif i%3==1:box(x+sw*1.2,ry,1.56,.075,.006,.10,st,.006)
        else:ring(x+sw*1.2,ry,1.60,.05,.006,st);[tube([(x+sw*1.2-.045+q*.018,ry,1.565),(x+sw*1.2-.045+q*.018,ry,1.64)],.0018,st) for q in range(6)]
    # ชั้นชามสองกอง ขวดเครื่องปรุง
    sx=1.72;[box(sx,Y-.18,z,1.45,.30,.03,wd,.006) for z in(1.36,1.86)];[box(sx+s*.70,Y-.05,1.22,.03,.05,.7,wd,.004) for s in(-1,1)]
    for i in range(6):bowl(sx-.45,Y-.19,1.39+i*.030,'#eef0ea',.088)
    for i in range(12):bowl(sx-.12+(i//6)*.21,Y-.19,1.39+(i%6)*.030,'#f0ead8',.088,'#c8604a')
    for i in range(7):x=sx-.58+i*.115;cyl(x,Y-.18,1.89,.036,.13+.03*(i%3),mat(['#6a3a24','#d8c89a','#3a5a3a','#a83a2a','#e0b050','#4a3020','#c8d0c8'][i],'gloss',rough=.2,var=.05),seg=20);cyl(x,Y-.18,2.02+.03*(i%3),.020,.03,mat(['#c8504a','#e8e0c8'][i%2],'gloss'),seg=14)
    box(sx+.45,Y-.18,1.89,.26,.22,.20,mat('#c8a050','metal',rough=.3,var=.1),.02)
    # เขียง ขิง ต้นหอม มีด ตะกร้าไข่ ใบสั่งเสียบตะปู ปฏิทินกลับด้าน
    cx=1.05;cyl(cx,by-.10,.89,.19,.05,mat('#b8864e','wood',var=.3),seg=40,bev=.008);[ball(cx-.07+i*.045,by-.06+.03*(i%2),.955,.026,mat('#d8b070','fabric',var=.2,scale=12),(1.3,.8,.7)) for i in range(4)];[tube([(cx-.14+.006*i,by-.17+.008*i,.947),(cx+.02+.01*i,by-.19+.012*i,.95),(cx+.17,by-.20+.014*i,.947)],.0055,mat('#5fae4a' if i%2 else '#a8d880','fabric')) for i in range(7)];box(cx+.05,by-.27,.945,.20,.045,.004,st,0,rot=(0,0,12));box(cx+.20,by-.24,.942,.11,.028,.018,dk,.006,rot=(0,0,12))
    ex=1.72;ez=.89;loft([(0,0,0,.13,.10,0,9,0),(.07,0,0,.16,.125,0,9,0)],mat('#a87a42','fabric',var=.35,scale=20),30,False) if False else None;k=grp();cyl(0,0,0,.12,.075,mat('#a87a42','fabric',var=.35,scale=22),r2=.16,seg=32);[ball(.095*math.cos(i*.9)*(1 if i<7 else .4),.095*math.sin(i*.9)*(1 if i<7 else .4),.085+.018*(i>6),.032,mat(['#e8c4a0','#dcb088','#f0d4b4'][i%3],'gloss',rough=.5,var=.05),(1,1,1.2)) for i in range(11)];endgrp(k,(ex,by-.06,ez));mug(2.12,by-.05,.89,'#5a8fa8',.046)
    box(.48,Y-.035,1.32,.13,.004,.19,mat('#efe4c8','fabric',var=.14),0,rot=(0,3+1.5*math.sin(a2),0));box(.485,Y-.040,1.33,.12,.004,.17,mat('#f6ecd4','fabric',var=.1),0,rot=(0,-5+2*math.sin(a2),0));cyl(.48,Y-.06,1.49,.006,.06,st,rot=(90,0,0),seg=10);[box(.485,Y-.046,1.46-i*.026,.08-.01*(i%2),.002,.005,mat('#7a6a50','fabric',var=0),0,rot=(0,-5+2*math.sin(a2),0)) for i in range(5)]
    box(-2.22,Y-.02,1.30,.34,.012,.46,mat('#ddd4bc','fabric',var=.12),.002);cyl(-2.22,Y-.04,1.77,.006,.05,st,rot=(90,0,0),seg=10)
    # หม้อหุงข้าวซ้าย กระสอบข้าว ตะกร้าผัก เก้าอี้กลม
    cyl(-1.62,by,.89,.17,.25,mat('#e4dcc8','gloss',rough=.3,var=.04),seg=40,bev=.02);cyl(-1.62,by,1.14,.165,.05,st,r2=.12,seg=40);ball(-1.62,by,1.205,.022,dk);ball(-1.62,by-.17,.97,.010,mat('#ffb040','emit',emit=16));box(-1.62,by-.172,.945,.09,.01,.06,dk,.006)
    sack(-2.12,.10,0,20,'#d8c8a0',5,.62,.42,.20);sack(-2.05,.12,.19,-14,'#cdbb90',9,.58,.40,.18);k=grp();[box(x,y,0,.02 if x else .42,.02 if y else .30,.22,mat('#3f7f9a','gloss',rough=.4),.004) for x,y in((-.21,0),(.21,0),(0,-.15),(0,.15))];[ball(r.uniform(-.14,.14),r.uniform(-.08,.08),.20,.075,mat(r.choice(['#5a9a44','#7ab858','#4a8a3c']),'fabric',var=.25,scale=9),(1.1,1,.8)) for i in range(9)];endgrp(k,(1.95,-.05,0),-14);0
    [ball(bx+1.4*math.cos(a2+i*3)*.3,by-.5,1.95+.05*math.sin(a2+i*3),.006,mat('#2a2018','gloss')) for i in range(2)]
    # โต๊ะสเตนเลสหน้ากล้อง: ถาดไม้ชามข้าวต้มพูนไอ ขิงซอย ต้นหอม ทัพพี ผ้าพับ
    ty=-.72;box(.0,ty,.74,3.6,.66,.045,st,.012);[box(s*1.5,ty,0,.06,.5,.74,s2,.006) for s in(-1,1)]
    box(-.35,ty-.02,.785,.92,.46,.025,wd,.012);[box(-.35+s*.45,ty-.02,.80,.025,.46,.05,wd,.006) for s in(-1,1)]
    for i in range(6):
        x=-.63+(i%3)*.28;y=ty-.12+(i//3)*.21;bowl(x,y,.81,'#f0ead8',.098,'#c8604a');cyl(x,y,.868,.088,.006,mat('#fbf4e2','gloss',rough=.2,var=.10,scale=14),seg=32);[ball(x+.05*math.cos(q*2.1+i),y+.045*math.sin(q*2.1+i),.877,.010,mat(['#6fbf4a','#e0b868','#6fbf4a','#f0a050'][q%4],'fabric'),(1.3,1,.5)) for q in range(6)]
        for q in range(2):p=(ph+q/2+i*.17)%1;mist_card(x+.03*math.sin(a2+i),y-.02,.93+.30*p,.20+.16*p,.24,'#fff4e4',.75*math.sin(p*math.pi)+.02,.70,seed=i*3+q,scale=5,side=True)
    cyl(.52,ty+.02,.785,.085,.018,mat('#5a8fa8','gloss',rough=.2),r2=.115,seg=32);[box(.52+r.uniform(-.06,.06),ty+.02+r.uniform(-.05,.05),.805+.006*(i%3),.05,.006,.006,mat('#ecc878','fabric'),0,rot=(0,0,r.uniform(0,180))) for i in range(26)]
    cyl(.82,ty-.06,.785,.075,.018,mat('#c8604a','gloss',rough=.2),r2=.10,seg=32);[ball(.82+r.uniform(-.055,.055),ty-.06+r.uniform(-.05,.05),.808,.012,mat(['#6fbf4a','#a8dc80'][i%2],'fabric'),(1,1,.6)) for i in range(26)]
    box(1.22,ty,.785,.34,.24,.03,mat('#e8dcc0','fabric',var=.12),.01,rot=(0,0,-10));box(1.22,ty-.04,.815,.34,.03,.004,mat('#c8503a','fabric'),0,rot=(0,0,-10));tube([(-1.10,ty-.12,.80),(-1.32,ty+.10,.82),(-1.40,ty+.18,.86)],.010,st);ball(-1.07,ty-.15,.81,.055,st,(1,1,.5))
    lamp(-2.3,-2.8,2.3,26,'#ff9f5a',1.4,'AREA',look=(-1,1,1));lamp(2.4,-2.6,2.3,24,'#ffc890',1.4,'AREA',look=(1.5,1,1));lamp(.1,-1.8,2.7,24,'#ffe0b0',(1.6,.5),'AREA',look=(.1,.8,.6))
LAMPS=[('pot',(-.55,1.3,1.38)),('hood',(-.25,1.1,2.0)),('fire',(-.55,1.0,.99)),('fan',(-1.65,1.7,2.22))]
if __name__=='__main__':run2('u_cook',build,(0,0,640,370),LAMPS,thr=6,feather=4)
