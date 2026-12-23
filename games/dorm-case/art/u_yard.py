# โรงเก็บรถน้ำ: เพิงสังกะสีเปิดข้าง รถบรรทุกน้ำเก่าสีฟ้า เต็นท์พับ หม้อใบใหญ่ เครื่องมือ คราบน้ำมัน โคมงาน ถนนดินกับไฟถนน
from blib import *
CAM=(0,-8.6,2.9);LOOK=(0,1,1.42)
HL=(-.75,-.9,3.55,.8)   # โคมงาน x y จุดแขวน ความยาว
def wheel(x,y,r,w=.28):
    ty=mat('#1c1c1e','fabric',rough=.85,var=.25,scale=12);rim=mat('#a8b0b4','metal',rough=.45,var=.45,scale=6)
    cyl(x,y,r,r*.86,w,ty,rot=(90,0,0),seg=40)
    for s in(-1,1):
        ring(x,y+s*w*.36,r,r*.84,r*.17,ty);
        cyl(x,y+s*(w/2+.006),r,r*.52,.02,rim,rot=(90,0,0),seg=32);ring(x,y+s*(w/2+.018),r,r*.4,r*.045,rim)
        cyl(x,y+s*(w/2+.03),r,r*.17,.05,rim,rot=(90,0,0),seg=16,bev=.008)
        for i in range(6):a=i*math.pi/3;ball(x+math.cos(a)*r*.3,y+s*(w/2+.022),r+math.sin(a)*r*.3,r*.04,mat('#3a3e44','metal'))
def truck(day):
    bl=mat('#3f7fb0','gloss',rough=.52,var=.3,scale=2.2);bl2=mat('#326890','gloss',rough=.4,var=.35,scale=3);rust=mat('#7a4a30','metal',rough=.7,var=.5,scale=9);ch=mat('#2a2c30','metal',rough=.55,var=.35);al=mat('#aab2b8','metal',rough=.35,var=.3)
    glass=mat('#9ac0d4' if day else '#182436','gloss',rough=.06,var=.08);cream=mat('#d8d0bc','gloss',rough=.4,var=.25)
    box(.15,0,.68,4.7,1.1,.16,ch,.02)
    for y in(-.62,.62):
        for x,rr in((-1.55,.5),(.95,.5),(2.02,.5)):wheel(x,y*1.12,rr,.3)
    # หัวรถ (หันซ้าย)
    prof=[(-2.55,.78),(-1.08,.78),(-1.08,2.28),(-1.2,2.38),(-2.08,2.38),(-2.26,2.28),(-2.47,1.66),(-2.55,1.55)]
    n=len(prof);vs=[(x,-.82,z) for x,z in prof]+[(x,.82,z) for x,z in prof];fs=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
    o=mesh(vs,fs,bl);b=o.modifiers.new('b','BEVEL');b.width=.07;b.segments=3
    for s in(-1,1):
        y=s*.826
        mesh([(-2.2,y,1.66),(-1.62,y,1.66),(-1.62,y,2.2),(-2.04,y,2.2)],[(0,1,2,3)],glass)
        tube([(-2.2,y,1.66),(-1.62,y,1.66),(-1.62,y,2.2),(-2.04,y,2.2)],.022,ch,True)
        tube([(-2.28,y,.92),(-2.28,y,1.55),(-2.2,y,1.62),(-1.55,y,1.62),(-1.55,y,.92)],.008,ch,True)
        box(-1.7,y+s*.008,1.45,.16,.02,.04,al,.006)
        tube([(-2.33,y,1.8),(-2.52,y+s*.2,1.78),(-2.52,y+s*.2,2.1)],.016,ch);box(-2.52,y+s*.2,1.86,.06,.13,.26,ch,.02)
        ring(-1.55,s*.8,.5,.6,.065,bl2,rot=(90,0,0)) if False else None
        tube([(-1.55+math.cos(a)*.6,s*.8,.5+math.sin(a)*.6) for a in[i*math.pi/14 for i in range(1,14)]],.07,bl2)
        tube([(x_+math.cos(a)*.57,s*.8,.5+math.sin(a)*.57) for x_ in(.95,) for a in[i*math.pi/12 for i in range(2,11)]],.045,ch)
        tube([(2.02+math.cos(a)*.57,s*.8,.5+math.sin(a)*.57) for a in[i*math.pi/12 for i in range(2,11)]],.045,ch)
        box(-1.98,s*.86,.56,.42,.16,.07,ch,.015)
    box(-2.62,0,.68,.16,1.72,.24,cream,.05)
    for s in(-1,1):
        cyl(-2.56,s*.58,1.1,.11,.05,al,rot=(0,90,0),seg=24);cyl(-2.585,s*.58,1.1,.085,.02,mat('#e8ecf0','glass'),rot=(0,90,0),seg=24);box(-2.56,s*.72,1.28,.04,.1,.07,mat('#d88a28','gloss'),.01)
    for k in range(5):box(-2.562,0,1.0+k*.08,.02,.7,.035,ch,.004)
    for s in(-1,1):tube([(-2.3,s*.22,2.27),(-2.5,s*.1,1.75)],.006,ch)
    # ถังน้ำ
    zc=1.56;cyl(.55,0,zc,.7,2.9,bl,rot=(0,90,0),seg=56,bev=.14)
    for x in(-.55,.55,1.65):ring(x,0,zc,.705,.028,bl2,rot=(0,90,0))
    for x in(-.35,1.45):box(x,0,.82,.16,1.2,.24,ch,.02)
    cyl(.1,0,zc+.68,.2,.12,bl2,seg=24,bev=.02);cyl(.1,0,zc+.8,.23,.04,al,seg=24,bev=.01)
    tube([(-.8,-.3,zc+.7),(1.9,-.3,zc+.7)],.018,al)
    for x in(-.8,.55,1.9):tube([(x,-.3,zc+.62),(x,-.3,zc+.7)],.015,al)
    for y in(-.62,.02):tube([(2.12,y*.4-.28,.8),(2.12,y*.4-.28,2.05),(1.9,y*.4-.28,2.3)],.018,al)
    for k in range(5):tube([(2.12,-.53,.95+k*.24),(2.12,-.27,.95+k*.24)],.014,al)
    tube([(1.6,-.5,.98),(1.6,-.82,.9),(1.9,-.82,.9)],.055,ch);cyl(1.62,-.84,.9,.09,.05,rust,rot=(90,0,0),seg=20);ring(1.62,-.88,.9,.085,.012,mat('#a83a30','gloss'))
    # สายยางม้วนแขวนข้างรถ
    hz=mat('#4a5a3a','gloss',rough=.55,var=.3,scale=14)
    cyl(.3,-.72,1.02,.33,.02,ch,rot=(90,0,0),seg=32);cyl(.3,-.76,1.02,.08,.12,rust,rot=(90,0,0),seg=16)
    for k in range(3):tube([(.3-math.cos(k*1.047)*.32,-.745,1.02-math.sin(k*1.047)*.32),(.3+math.cos(k*1.047)*.32,-.745,1.02+math.sin(k*1.047)*.32)],.012,al)
    for k in range(4):ring(.3+k*.012,-.74-k*.035,1.02+k*.008,.3-k*.018,.032,hz)
    tube([(.55,-.8,.9),(.85,-.84,.55),(1.05,-.9,.12),(1.5,-1.2,.04),(2.3,-1.35,.04),(2.8,-1.05,.04)],.032,hz);cyl(2.86,-1.02,.045,.045,.18,mat('#c8a048','metal'),rot=(0,90,35),seg=12)
    for k in range(70):
        r=random.Random(k*7);x=r.uniform(-.8,1.9);a=r.uniform(.9,2.1);box(x,-math.sin(a)*.708,zc-math.cos(a)*.0-.1+r.uniform(-.55,.4) if False else zc+math.cos(a)*.705,r.uniform(.01,.04),.004,r.uniform(.02,.14),rust,0,rot=(math.degrees(a)-90,0,0))
    box(2.55,0,.66,.08,1.6,.14,ch,.015)
    for s in(-1,1):box(2.6,s*.62,.69,.03,.22,.09,mat('#a82820','gloss'),.008);box(2.5,s*.68,.16,.03,.32,.42,mat('#18181a','fabric'),.004)
def build(ph=0,day=False):
    a2=2*math.pi*ph
    if day:scene(cam=CAM,look=LOOK,lens=31,sky=('#5b9ada','#d8e8ee',.95),exposure=-.1,seed=7)
    else:scene(cam=CAM,look=LOOK,lens=31,sky=('#0c1538','#46508a',.8),exposure=.9,seed=7)
    r=random.Random(77)
    # พื้นดินนอกเพิง พื้นปูนในเพิง
    terrain(-20,20,-9,30,.35,lambda x,y:-.06+.018*fbm(x,y,1.5,2),mat('#8a6a4a' if day else '#6a503c','concrete',var=.45,scale=1.6))
    box(-1.35,.6,-.1,8.4,4.8,.11,mat('#8a867c','concrete',var=.45,scale=1.3,rough=.55),.01)
    for x in(-2.9,.1):box(x,.6,.011,.025,4.8,.002,mat('#4a4740','concrete'),0)
    def stain(x,y,rx,ry,seed,c='#1c1a18',rough=.12,z=.013):
        vs=[(x,y,z+.001)]+[(x+math.cos(i/28*6.283)*rx*(1+.5*fbm(math.cos(i/28*6.283),math.sin(i/28*6.283),1.6,seed)),y+math.sin(i/28*6.283)*ry*(1+.5*fbm(math.cos(i/28*6.283),math.sin(i/28*6.283),1.6,seed+2)),z) for i in range(28)]
        mesh(vs,[(0,i+1,(i+1)%28+1) for i in range(28)],mat(c,'gloss',rough=rough,var=.4,scale=5))
    for i,(x,y,a) in enumerate(((-1.9,-.85,.5),(.45,-1.1,.32),(1.1,-.6,.18),(-.6,-1.45,.14),(-2.9,-1.3,.22))):stain(x,y,a,a*.55,i,z=.013+i*.0005)
    for i in range(40):x=r.uniform(-4.5,2.2);y=r.uniform(-1.6,1.2);stain(x,y,r.uniform(.015,.05),r.uniform(.012,.035),i+20,'#3a342c',.35,.014)
    # โครงเพิง
    st=mat('#5a4434','metal',rough=.65,var=.5,scale=8);tin=mat('#8a989e','metal',rough=.5,var=.4,scale=1.6);tin2=mat('#8a5a44','metal',rough=.65,var=.55,scale=4)
    for x in(-5.45,2.75):
        for y in(-1.7,2.9):box(x,y,0,.13,.13,3.55 if y<0 else 3.9,st,.012);box(x,y,0,.34,.34,.12,mat('#77736a','concrete',var=.3),.02)
    for y,z in((-1.7,3.55),(2.9,3.9)):box(-1.35,y,z,8.5,.12,.14,st,.008)
    for x in(-5.45,-2.7,.05,2.75):tube([(x,-1.95,3.66),(x,3.2,4.06)],.05,st)
    for x in(-5.45,2.75):
        for s in(1,-1) if x<0 else(-1,):tube([(x,-1.7,2.95),(x+s*.6,-1.7,3.55)],.035,st)
    for i in range(54):
        x=-5.7+i*.158;cyl(x,.62,3.8,.062,5.3,tin2 if i%9 in(3,4) and i%2 else tin,rot=(94.5,0,0),seg=10)
    box(-1.48,-2.1,3.5,8.6,.05,.24,mat('#5c6a70','metal',rough=.55,var=.55,scale=3),.008)
    tube([(-5.78,-2.14,3.5),(2.82,-2.14,3.49)],.05,st);tube([(-5.6,-2.14,3.48),(-5.6,-1.85,3.3),(-5.6,-1.8,.1)],.035,st)
    for i in range(30):ball(-5.55+i*.29,-2.128,3.69,.014,st)
    # ฝาผนังหลังสังกะสี
    for i in range(52):
        x=-5.5+i*.155
        cyl(x,3.02,0,.066,2.65+(.03 if i%3 else 0),tin2 if i%11 in(5,6,7) else mat('#6c7c80','metal',rough=.55,var=.45,scale=2.5),seg=10)
    for z in(.5,2.3):box(-1.5,2.93,z,8.1,.04,.09,st,.004)
    truck(day) if False else None
    a0=grp();truck(day);endgrp(a0,(-.55,.95,.012),3)
    # กระดานเครื่องมือบนผนังหลังด้านซ้าย
    wd=mat('#7a5a38','wood',var=.4,scale=4);dk=mat('#2c3034','metal',rough=.45,var=.3);red=mat('#a83a30','gloss',rough=.4,var=.3);al=mat('#aab2b8','metal',rough=.35,var=.3)
    box(-4.45,2.9,1.15,1.5,.05,1.15,wd,.012)
    for i in range(5):
        x=-5.05+i*.17;tube([(x,2.85,1.55),(x,2.85,2.0+i*.03)],.016,al);ring(x,2.85,2.03+i*.03,.038+i*.003,.012,al);ring(x,2.85,1.52,.032,.012,al)
    tube([(-4.15,2.85,1.4),(-4.15,2.85,2.1)],.024,mat('#c8a060','wood'));box(-4.15,2.84,2.06,.24,.07,.09,dk,.012)
    mesh([(-3.98,2.84,1.95),(-3.86,2.84,2.1),(-3.78,2.84,1.3),(-3.96,2.84,1.34)],[(0,1,2,3)],al);box(-3.9,2.84,2.04,.14,.05,.16,red,.02)
    for k,(x,z) in enumerate(((-4.85,1.32),(-4.45,1.3))):
        for q in range(3):ring(x+q*.012,2.82-q*.02,z,.15-q*.012,.012,mat('#22262a' if k else '#c86a28','gloss'))
    box(-4.5,2.7,.95,1.6,.45,.06,wd,.01)
    for x in(-5.2,-3.8):box(x,2.7,0,.07,.4,.95,dk,.006)
    box(-4.9,2.68,1.01,.5,.24,.2,red,.025);box(-4.9,2.68,1.21,.52,.26,.04,mat('#7a2a24','gloss'),.012);tube([(-5.0,2.68,1.27),(-4.9,2.68,1.31),(-4.8,2.68,1.27)],.012,dk)
    for i,c in enumerate(('#2a4a8a','#d8a830','#4a7a4a')):cyl(-4.45+i*.17,2.7,1.01,.065,.22,mat(c,'metal',rough=.4,var=.35,scale=8),seg=18,bev=.01)
    for i,c in enumerate(('#3a6a9a','#b83a2e')):box(-4.95+i*.42,2.6,.02,.34,.2,.44,mat(c,'gloss',rough=.45,var=.3),.05);cyl(-4.86+i*.42,2.6,.46,.035,.06,dk,seg=10)
    # เต็นท์พับกองซ้อน ถุงเสาเต็นท์
    a0=grp()
    z=0
    for i,c in enumerate(('#3f6a8a','#6a8a44','#c8682e','#b8a070','#4a6e66')):
        h=.19-i*.008;x=r.uniform(-.06,.06);w=1.05-i*.07
        box(x,0,z,w,.66-i*.03,h,mat(c,'fabric',var=.3,scale=7),.07,rot=(0,0,r.uniform(-6,6)))
        for q in(-.26,.26):box(x+q,-.005,z-.002,.055,.68-i*.03,h+.006,mat('#1c1e22','fabric'),.012)
        z+=h
    for k,c in enumerate(('#2e4a3a','#5a4a6a')):
        cyl(-.02+k*.05,0,z+.08,.09,1.15,mat(c,'fabric',var=.25,scale=10),rot=(0,90,k*7),seg=20,bev=.02);z+=.15
    endgrp(a0,(-4.45,.15,.012),14)
    for k,(x,a) in enumerate(((-5.2,-7),(-5.02,4))):cyl(x,1.05+k*.1,0,.1,1.5,mat(['#8a3c46','#3f6a8a'][k],'fabric',var=.25,scale=10),seg=18,bev=.03)
    # หม้อใบใหญ่ เตาแก๊ส ถังแก๊ส กระชอน
    po=mat('#aeb4ba','metal',rough=.34,var=.3,scale=3)
    def pot(x,y,z,rr,h,lid=True):
        cyl(x,y,z,rr,h,po,seg=40,bev=.02);ring(x,y,z+h,rr,.016,po,rot=(0,0,0))
        for s in(-1,1):tube([(x+s*rr,y-.07,z+h*.78),(x+s*(rr+.09),y,z+h*.78),(x+s*rr,y+.07,z+h*.78)],.014,po)
        if lid:cyl(x,y,z+h,rr*1.02,.07,po,r2=rr*.45,seg=40);cyl(x,y,z+h+.07,.045,.06,dk,seg=12)
        else:cyl(x,y,z+h-.02,rr*.93,.008,mat('#3a3e42','metal'),seg=32)
    pot(2.62,-.8,0,.38,.5);pot(2.62,-.8,.57,.28,.34);pot(3.4,-.25,.0,.3,.66,False);pot(3.3,-1.35,0,.24,.3)
    tube([(3.36,-.3,.3),(3.55,-.45,1.15)],.022,wd);ball(3.55,-.45,1.16,.07,po,(1,1,.4))
    gas=mat('#c8682e','gloss',rough=.4,var=.3,scale=4)
    for x in(1.95,):cyl(x,1.85,0,.19,.52,gas,seg=28,bev=.08);ring(x,1.85,.58,.1,.018,dk,rot=(0,0,0));cyl(x,1.85,.52,.03,.07,al,seg=10)
    for k in range(3):cyl(-2.05+k*.03,-1.55,.02+k*.075,.26,.07,mat('#c8ccd0','metal',rough=.3),r2=.3,seg=28) if False else None
    for x,y,z in((-3.35,-1.25,0),(-3.3,-1.22,.3),(-2.7,-1.4,0)):
        c=mat('#3a7a5a' if z else '#c84a3a','gloss',rough=.45,var=.25)
        box(x,y,z,.56,.4,.03,c,.006)
        for s in(-.27,.27):box(x+s,y,z+.03,.025,.4,.24,c,.006)
        for s in(-.19,.19):box(x,y+s,z+.03,.56,.025,.24,c,.006)
        for q in range(5):
            if z or x>-3:mug(x-.2+q*.1,y+(q%2)*.1-.05,z+.06,['#e8e4da','#3f6a9a'][q%2],.042)
    # ล้ออะไหล่ ถังน้ำมัน
    wheel(1.75,2.5,.44,.26)
    for x,y,c in((2.35,2.45,'#355a70'),(2.3,1.75,'#7a4a30') ):
        cm=mat(c,'metal',rough=.55,var=.5,scale=5);cyl(x,y,0,.28,.82,cm,seg=32,bev=.02)
        for z_ in(.05,.28,.55,.78):ring(x,y,z_,.283,.014,cm,rot=(0,0,0))
    for i in range(14):x=r.uniform(-5,3);y=r.uniform(-1.5,.2);tube([(x,y,.022),(x+r.uniform(-.1,.1),y+r.uniform(-.1,.1),.022)],.008,al)
    # โคมงานห้อย แกว่งเบา ๆ
    sw=.1*math.sin(a2);hx_,hy,hz_,L=HL
    bxx,bzz=hx_+math.sin(sw)*L,hz_-math.cos(sw)*L
    tube([(hx_,hy,hz_),(bxx,hy,bzz)],.01,mat('#14161a','fabric'))
    a0=grp()
    cyl(0,0,-.07,.07,.1,mat('#c8782a','gloss'),seg=20,bev=.015);ball(0,0,-.15,.06,mat('#ffc070','emit',emit=1 if day else 12),(1,1,1.3))
    for q in range(6):a=q*1.047;tube([(math.cos(a)*.065,math.sin(a)*.065,-.06),(math.cos(a)*.11,math.sin(a)*.11,-.17),(0,0,-.29)],.006,dk)
    ring(0,0,-.17,.11,.006,dk,rot=(0,0,0));cyl(0,0,-.02,.16,.05,dk,r2=.06,seg=24)
    e=endgrp(a0,(bxx,hy,bzz),0,1.45);e.rotation_euler=(0,-sw,0)
    if not day:
        lx,lz=hx_+math.sin(sw)*(L+.3),hz_-math.cos(sw)*(L+.3)
        lamp(lx,hy-.05,lz,110,'#ffb45e',.09)
    # รั้ว เสาไฟ ถนนดินข้างนอก
    road=mat('#9a7a56' if day else '#7a5c42','concrete',var=.4,scale=2.5)
    box(5.3,6,-.04,2.4,34,.012,road,0,rot=(0,0,-6))
    for y in[-3+i*.9 for i in range(20)]:
        x=3.85+(y-1)*.02+(.0)
        if y>3.0:box(x,y,0,.09,.09,.9,wd,.008)
    for z_ in(.5,.8):tube([(3.89,3.0,z_),(4.1,13,z_)],.02,wd)
    sp=mat('#4a525a','metal',var=.3);    cyl(4.45,3.2,0,.08,3.55,sp,seg=14);tube([(4.45,3.2,3.55),(4.6,3.2,3.82),(4.9,3.2,3.84)],.045,sp)
    cyl(4.95,3.2,3.7,.24,.15,sp,r2=.09,seg=20);ball(4.95,3.2,3.67,.1,mat('#ffd9a0','emit',emit=.3 if day else 55))
    if not day:lamp(4.9,3.2,3.45,430,'#ffa040',.1)
    for z_,s in((3.6,.3),(3.85,.25)):tube(sag((4.45,3.2,z_-.45),(9,20,z_),s,20),.008,mat('#14161a','fabric'))
    cp=('#3a6838','#54823c','#2c5430') if day else ('#1e342c','#2a4636','#142420')
    B=[bush(1.0,.8,1000,.11,i,cp) for i in range(3)];L_=[bush(1.6,1.4,1600,.15,20+i,cp,9,trunk=2.2) for i in range(3)];P_=[pine(5.5,1.5,i,cp,n=900) for i in range(3)]
    for i in range(90):
        x=r.uniform(-22,22);y=r.uniform(8,26)
        if 3.6<x<8.5+(y-8)*.05:continue
        inst(L_[i%3] if i%3 else P_[i%3],x,y,-.3,r.uniform(.7,1.25),r.uniform(0,6))
    for i,(x,y,s) in enumerate(((9.0,1.0,.8),(9.6,4.5,1.0),(7.8,9.5,.9),(-8.4,3.5,1.2),(-9.2,0,1.0))):inst(L_[i%3],x,y,-.3,s,i)
    for i in range(46):
        x=r.choice((r.uniform(7.2,9.8),r.uniform(3.3,3.8),r.uniform(-9,-6.2)));y=r.uniform(-2.5,9)
        if 3<x<4 and y<3:continue
        inst(B[i%3],x,y,.12,r.uniform(.25,.7),i)
    grass(900,(-10,10),(-5,9),lambda x,y:-.05,cp if day else ('#2e4628','#3c542e','#22361e'),h=(.05,.2),seed=6,keep=lambda x,y:(x<-5.8 or x>3.0 or y<-2.1) and not(4.2<x-(y-6)*.1<6.3),blades=8)
    for i in range(420):
        x=r.uniform(-8,8);y=r.uniform(-4.5,6)
        if -5.55<x<2.85 and -1.8<y<3:continue
        rock(x,y,-.04,r.uniform(.012,.045),mat('#8a7a66','concrete',var=.3),i)
    for i in range(3):stain(4.8+i*.4,-1.6-i*.7,.45-i*.08,.16,i+60,'#2a2420',.06,-.035)
    city(y=45,x0=-40,x1=40,base=-3,hmin=4,hmax=7,seed=14,lit=0 if day else .12,color='#9ab0c0' if day else '#141c36')
    if day:
        lamp(7,-9,11,3.9,'#fff0d4',0,'SUN',look=(1,1,0));lamp(-1,-4,3.0,80,'#e8f0ff',4,'AREA',look=(-1,1.5,.8));lamp(-2,1.0,3.3,45,'#fff0dc',3,'AREA',look=(-2,2,0))
    else:
        stars(90,70,9,30,45,seed=4)
        lamp(-9,-6,7,130,'#7890e0',4,'AREA',look=(-2,0,1));lamp(3,-6,4,80,'#6a80d0',3,'AREA',look=(0,1,1));lamp(-3.6,1.2,2.9,26,'#ffb878',1.2,'AREA',look=(-4.4,2.6,.8));lamp(5,8,5,180,'#8aa0e8',4,'AREA',look=(5,5,0))
if __name__=='__main__':
    run2('u_yard',build,(96,40,360,300),[('workL',(-.75,-.9,2.6)),('street',(4.95,3.2,3.67))],thr=8,feather=22)
