# สวนบ้านพักคนชรา: ม้าหินใต้ต้นมะม่วง ระเบียงกระเบื้อง รถเข็น กระดิ่งลม ผ้าตากไหวลม ตะกร้าส้ม
from blib import *
from u_s13lib import *
CAM=(-.2,-7.0,1.95);LOOK=(.15,1.5,1.45)
def wheelchair():
    k=mat('#1c1e22','fabric',var=.1);st=mat('#b8c2c8','metal',rough=.22,var=.08);bl=mat('#2f5a80','fabric',var=.15,scale=9)
    for s in(-1,1):
        ring(0,s*.3,.31,.3,.02,k);ring(0,s*.34,.31,.25,.009,st);cyl(0,s*.3,.31,.04,.07,st,rot=(90,0,0),seg=16)
        for i in range(10):a=i*math.pi/5;tube([(0,s*.3,.31),(math.cos(a)*.29,s*.3,.31+math.sin(a)*.29)],.0035,st)
        ring(.44,s*.24,.09,.075,.02,k);tube([(.44,s*.24,.1),(.42,s*.24,.24),(.42,s*.25,.5)],.014,st)
        tube([(-.2,s*.25,.2),(-.22,s*.25,.98),(-.34,s*.25,1.0)],.015,st);tube([(-.34,s*.25,1.0),(-.45,s*.25,.99)],.022,k)
        tube([(-.21,s*.25,.74),(.26,s*.25,.74),(.34,s*.25,.68),(.42,s*.25,.5),(-.2,s*.25,.5)],.014,st);box(.04,s*.25,.745,.34,.05,.035,k,.012)
        tube([(.42,s*.2,.48),(.56,s*.18,.16)],.013,st);box(.6,s*.13,.14,.17,.13,.02,k,.006,rot=(0,8,0))
    box(.1,0,.48,.48,.46,.05,bl,.018);box(-.2,0,.52,.04,.46,.44,bl,.015)
    box(.08,0,.53,.42,.4,.06,mat('#c87858','fabric',var=.15,scale=12),.025)
    cloth(-.24,0,.99,.42,.4,mat('#d8c48a','fabric',var=.18,scale=14),0,0,3,2).rotation_euler=(0,0,0)
def build(ph=0,day=False):
    a2=math.tau*ph
    if day:scene(cam=CAM,look=LOOK,lens=28.5,sky=('#6cb0ec','#e8f0e4',1.1),exposure=-.05,seed=81)
    else:scene(cam=CAM,look=LOOK,lens=28.5,sky=('#34407c','#f0a070',.9),exposure=.3,seed=81)
    r=random.Random(17)
    gc=('#5c8c44','#74a050','#48763a') if day else ('#4c6a44','#5c7a48','#3c5840')
    lc=('#4c8040','#64984a','#3a6a36') if day else ('#3e5e40','#506e44','#2f4c38')
    H=lambda x,y:.03*fbm(x,y,.4,2)
    terrain(-12,12,-8,20,.5,H,mat('#6a8a48' if day else '#50643f','fabric',var=.35,scale=1.2))
    path=lambda x,y:abs(x+.2-.9*math.sin(y*.35+.6))<.75 and y<3.2
    grass(3000,(-9,9),(-5.4,9),H,gc,h=(.05,.15),seed=3,keep=lambda x,y:not path(x,y) and not(x>.55 and y>2.8),phase=ph,amp=.025,blades=8)
    st=[mat(c,'concrete',var=.3,scale=3) for c in('#b0a48e','#bcb09a','#a2967f')]
    for i in range(20):# แผ่นทางเดิน
        y=-5.2+i*.44;x=-.2+.9*math.sin(y*.35+.6);rock(x+r.uniform(-.06,.06),y,.012,r.uniform(.34,.4),st[i%3],i,(1.15,.62,.12))
    # อาคารชั้นเดียว ระเบียงกระเบื้อง
    wl=mat('#ecdcb4','wall',var=.14,scale=1.2);wd=mat('#7a4c2c','wood',var=.3,rough=.4,scale=3);wh=mat('#f0ebdc','wall',var=.06);rf=mat('#b05a34','tile',rough=.45,var=.25,scale=3)
    ex0,ex1=.9,9.0;FY=5.6;FZ=.32
    box((ex0+ex1)/2,4.6,-.1,ex1-ex0,2.6,FZ+.1-.04,mat('#b8a88c','concrete',var=.25),.02)
    for i in range(20):
        for j in range(6):box(ex0+.21+i*.42,3.5+j*.42,FZ-.03,.405,.405,.03,mat(('#c8704a','#d88a5c','#e8d8b0')[(i+j)%3 if (i+j)%2 else 2],'tile',rough=.2,var=.12,scale=3),.003)
    for i in range(2):box(2.6,3.2-i*.28,0,1.5,.3,FZ-.11-i*.1,mat('#c0b298','concrete',var=.2),.015)
    wall(FY,ex0,ex1,0,3.3,wl,holes=[(1.35,1.15,2.35,2.45),(3.0,FZ,4.0,2.55),(4.7,1.15,6.1,2.45)])
    box(ex0,7,0,.18,3,3.3,wl,0);box((ex0+ex1)/2,FY-.015,FZ,ex1-ex0,.02,.7,mat('#8ab0a0','wall',var=.15),0)
    tr=mat('#5a7f78','wood',var=.15,rough=.4)
    for x,w in((1.85,1.0),(5.4,1.4)):
        frame(x,FY,1.15,w,1.3,tr,.07,2,1,.16);box(x,FY+.5,1.15,w+.4,.04,1.4,mat('#ffd090' if not day else '#c8b890','emit',emit=1.4 if not day else .4),0)
        for s in(-1,1):cloth(x+s*w*.36,FY+.12,2.42,w*.3,1.22,mat('#f4ecd8','fabric',var=.05),ph,.05,2,x+s)
    frame(3.5,FY,FZ,1.0,2.23,tr,.07,1,1,.16);box(3.5,FY+.7,FZ,1.4,.04,2.4,mat('#f0b870' if not day else '#a08c68','emit',emit=.8 if not day else .3),0)
    for i in range(5):box(3.12,FY-.02,FZ+.15+i*.42,.32,.03,.36,tr,.012) if False else None
    box(2.86,FY-.2,FZ,.05,.5,2.2,tr,.01,rot=(0,0,-12))
    # หลังคาระเบียง เสา ราว
    a=math.radians(17)
    for i in range(24):
        for j in range(6):
            x=ex0-.25+i*.36;y=3.0+j*.5;box(x,y,2.72+(y-3)*math.tan(a),.34,.54,.05,rf,.012,rot=(17,0,0))
    box((ex0+ex1)/2,3.12,2.6,ex1-ex0+.4,.1,.12,wd,.008);cyl((ex0+ex1)/2,2.72,2.62,.07,ex1-ex0+.6,mat('#a8b0a8','metal',rough=.4),rot=(0,90,0),seg=16)
    for x in(1.1,3.75,6.4):box(x,3.35,FZ,.15,.15,2.35,wh,.012);box(x,3.35,FZ,.22,.22,.2,wh,.015)
    for z in(.5,.86):tube([(3.8,3.35,FZ+z),(9,3.35,FZ+z)],.028,wd)
    for i in range(16):box(4.0+i*.32,3.35,FZ+.04,.045,.04,.8,wh,.006)
    # กระดิ่งลมไม้ไผ่ โคมระเบียง
    cx=2.45;sw=.07*math.sin(a2);tube([(cx,3.1,2.6),(cx+sw*.4,3.1,2.36)],.006,wd);cyl(cx+sw*.4,3.1,2.33,.11,.03,wd,seg=20)
    for i in range(6):
        t=i*math.tau/6;L=.34+.05*(i%3);x=cx+sw*.4+math.cos(t)*.08;y=3.1+math.sin(t)*.08;d=.05*math.sin(a2+i*.8);tube([(x,y,2.33),(x+d*.4,y,2.22)],.003,wd);tube([(x+d*.4,y,2.22),(x+d,y,2.22-L)],.013,mat(('#d8b868','#c8a050')[i%2],'metal',rough=.3))
    ball(cx+sw*.7,3.1,2.05,.035,wd);box(cx+sw*1.3,3.1,1.62,.09,.006,.15,mat('#c84a38','gloss'),.004,rot=(0,-sw*160,0))
    lx=4.6;cyl(lx,4.3,2.86,.16,.1,mat('#e8e2cc','gloss'),r2=.08,seg=24);ball(lx,4.3,2.84,.08,mat('#ffd8a0','emit',emit=.4 if day else 14))
    if not day:lamp(lx,4.2,2.7,55,'#ffb868',.1)
    # เก้าอี้โยก โต๊ะเล็ก ต้นไม้ระเบียง
    a0=grp()
    for s in(-1,1):tube([(-.42,s*.26,.09),(-.2,s*.26,.02),(.1,s*.26,0),(.4,s*.26,.08)],.02,wd);tube([(-.22,s*.26,.03),(-.3,s*.26,1.05)],.02,wd);tube([(.25,s*.26,.04),(.24,s*.26,.62),(-.26,s*.26,.66)],.02,wd)
    for i in range(6):box(-.18+i*.085,0,.4,.07,.5,.025,wd,.004)
    for i in range(5):box(-.29,-.2+i*.1,.45,.02,.06,.62,wd,.004,rot=(0,-6,0))
    e=endgrp(a0,(5.35,4.35,FZ),-60);e.rotation_euler=(0,math.radians(4*math.sin(a2)),math.radians(-65))
    for i,(x,y,s) in enumerate(((1.35,3.75,1.25),(3.45,3.6,1.0),(1.75,5.2,1.3),(6.9,3.8,1.3))):plant(x,y,FZ,s,i+3,('#a8562f','#4a7a78','#c8a060')[i%3])
    # ต้นมะม่วงใหญ่ ลูกมะม่วง ม้าหินอ่อน
    mx,my=-2.7,1.9;tk=mat('#5a4434','wood',var=.45,scale=2)
    for (p,q,R) in(((mx,my,-.1),(mx+.1,my,1.2),.3),((mx+.1,my,1.2),(mx-.1,my,2.3),.24)):tube([p,tuple((p[i]+q[i])/2+(.05 if i==0 else 0) for i in range(3)),q],R,tk)
    for i in range(6):t=i*math.tau/6;tube([(mx,my,.35),(mx+math.cos(t)*.32,my+math.sin(t)*.3,.12),(mx+math.cos(t)*.75,my+math.sin(t)*.62,-.05)],.11,tk)
    for a_,b,z in((-1.5,-.3,3.3),(1.5,-.4,3.4),(-.6,.6,3.7),(.7,.5,3.9),(2.3,-.7,3.1),(-2.4,-.5,3.0)):tube([(mx,my,1.9),(mx+a_*.45,my+b*.4,2.6),(mx+a_,my+b,z)],.1,tk)
    sw=.035*math.sin(a2)
    for i,(a_,b,z,rx) in enumerate(((-1.9,-.4,3.4,1.15),(-.5,.2,4.0,1.3),(1.0,0,4.0,1.25),(2.2,-.5,3.45,1.05),(.3,-.7,3.35,1.0),(-3,-.2,3.0,.9),(-.9,-1.0,3.1,.85),(1.6,-1.0,3.15,.8))):leaves(mx+a_+sw*(1+i%3),my+b,z,rx,.62*rx,int(900*rx),.13,lc,i+30)
    for i in range(9):x=mx+r.uniform(-2.4,2.2);z=r.uniform(2.6,2.95);y=my-1.05+r.uniform(-.3,.2);d=.02*math.sin(a2+i);tube([(x,y,z+.22),(x+d,y,z)],.005,tk);ball(x+d,y,z-.07,.06,mat('#9ab040' if i%3 else '#e0b040','gloss',rough=.4),(.85,.85,1.25))
    mb=mat('#dcd8d0','tile',rough=.2,var=.22,scale=3);bx,by=-1.75,.35;a0=grp()
    box(0,0,.42,1.55,.46,.085,mb,.025);box(0,.2,.52,1.5,.09,.46,mb,.03)
    for s in(-1,1):box(s*.55,0,0,.16,.38,.43,mb,.03)
    endgrp(a0,(bx,by,0),7)
    box(bx+.36,by-.02,.51,.34,.27,.05,mat('#c8a060','wood',var=.3),.01);
    ring(bx+.36,by-.02,.56,.16,.022,mat('#b88a4c','wood',var=.4,scale=14),rot=(0,0,0));cyl(bx+.36,by-.02,.5,.15,.1,mat('#b88a4c','wood',var=.4,scale=14),r2=.17,seg=24)
    og=mat('#f08a24','gloss',rough=.45,var=.12,scale=20)
    for i in range(9):t=i*2.4;d=.0 if i==0 else .09;ball(bx+.36+math.cos(t)*d,by-.02+math.sin(t)*d,.62+(.05 if i<3 else 0),.052,og)
    ball(bx-.2,by-.08,.555,.052,og);cyl(bx+.02,by-.08,.505,.05,.07,mat('#d8e0d8','gloss',rough=.2),r2=.055,seg=20);cyl(bx+.02,by-.08,.572,.045,.004,mat('#b87830','gloss'),seg=16)
    a0=grp();wheelchair();endgrp(a0,(-.42,.75,.03),-128,1.12)
    # ราวตากผ้า
    lm=mat('#a8b0b0','metal',rough=.4)
    for x in(-6.8,-3.9):tube([(x,4.6,0),(x,4.6,1.95)],.03,lm);tube([(x,4.35,1.95),(x,4.85,1.95)],.022,lm)
    for y in(4.4,4.8):tube(sag((-6.8,y,1.95),(-3.9,y,1.95),.05,12),.007,lm)
    for i,(x,w,h,c) in enumerate(((-6.35,.6,.95,'#f0ece0'),(-5.65,.55,.7,'#8ab8c8'),(-5.0,.6,1.0,'#e8c0a0'),(-4.32,.55,.8,'#f0ece0'))):
        cloth(x,4.4,1.93,w,h,mat(c,'fabric',var=.08,scale=9),ph+i*.2,.13,1.6,i+1)
        for s in(-1,1):box(x+s*w*.35,4.39,1.89,.025,.03,.08,mat('#d8463a' if i%2 else '#3a88c8','gloss'),0)
    # พุ่มดอก รั้วเตี้ย แนวไม้หลัง
    fc=['#e85a70','#f8c848','#f4f0ec']
    for i in range(7):
        x=-8.4+i*1.25;leaves(x+sw*.5,6.6,.5,.75,.5,380,.09,lc,i+60)
        for q in range(8):ball(x+r.uniform(-.6,.6)+sw*.5,6.1+r.uniform(-.1,.2),r.uniform(.35,.95),.04,mat(fc[(i+q)%3],'fabric',var=0,emit=.1),(1,.7,1))
    for i in range(30):x=-9+i*.36;box(x,7.4,0,.1,.03,.95+.06*(i%2),wh,.01)
    for z in(.3,.7):box(-3.8,7.43,z,10.8,.03,.07,wh,.004)
    L_=[bush(1.9,1.7,1500,.17,20+i,lc,9,trunk=2.0) for i in range(3)]
    for i in range(16):inst(L_[i%3],-13+i*1.75+r.uniform(-.5,.5),12+r.uniform(-1.5,3),-.2,r.uniform(1.0,1.5),i)
    for i in range(5):leaves(.95+i*.3,2.95,.28,.28,.22,120,.06,lc,i+80);[ball(.95+i*.3+r.uniform(-.2,.2),2.75,.32+r.uniform(-.05,.15),.026,mat(fc[i%3],'fabric',var=0,emit=.1)) for q in range(4)]
    # ใบไม้ร่วงใต้มะม่วง บัวรดน้ำ
    for i in range(16):
        q=(ph+r.random())%1;x=mx+r.uniform(-2.4,2.6)+.3*math.sin(a2+i);y=my-1.2+r.uniform(-.8,.6);z=3.0*(1-q)+.05;t=a2+i*2;d=.06;u=Vector((math.cos(t),.3,math.sin(t)))*d;v=Vector((-math.sin(t),.5,math.cos(t)))*d*.45;p=Vector((x,y,z));mesh([p-u,p-v,p+u,p+v],[(0,1,2,3)],mat(('#d0b048','#a8a848')[i%2],'fabric',var=0,emit=.05))
    for i in range(50):x=mx+r.uniform(-2.6,2.8);y=my+r.uniform(-3,.8);t=r.uniform(0,6);d=.055;z=.07;mesh([(x-math.cos(t)*d,y-math.sin(t)*d,z),(x+math.sin(t)*d*.45,y-math.cos(t)*d*.45,z+.01),(x+math.cos(t)*d,y+math.sin(t)*d,z),(x-math.sin(t)*d*.45,y+math.cos(t)*d*.45,z+.01)],[(0,1,2,3)],mat(('#c8a040','#a89040','#b87838')[i%3],'fabric',var=0))
    wc=mat('#4a8a7c','metal',rough=.35,var=.15);cyl(.75,2.0,.03,.13,.24,wc,seg=24,bev=.01);tube([(.64,2.0,.1),(.45,2.0,.24),(.38,2.0,.33)],.018,wc);ring(.88,2.0,.18,.09,.012,wc,rot=(90,0,0))
    if day:
        lamp(7,-6,9,4.6,'#fff0cc',0,'SUN',look=(0,2,0));lamp(3.8,4.2,2.6,30,'#fff2dc',(4,.8),'AREA',look=(3.8,4.4,0))
    else:
        lamp(-10,-3,3.6,3.2,'#ff9a58',0,'SUN',look=(0,2,.6));lamp(-2,-7,5,120,'#ffd0a8',4,'AREA',look=(-.5,.5,.5));lamp(3,-6,5,110,'#8a98e8',4,'AREA',look=(1,2,1));lamp(1.85,5.2,1.8,14,'#ffc078',(.9,1.2),'AREA',look=(1.6,3,.5))
LAMPS=[('chime',(2.45,3.1,2.1)),('porch',(4.6,4.3,2.84)),('laundry',(-5.4,4.4,1.5)),('oranges',(-1.39,.33,.62)),('door',(3.5,5.6,1.4))]
if __name__=='__main__':run2('u_care',build,(30,20,560,290),LAMPS,thr=8,feather=10)
