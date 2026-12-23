# ลานกางเต็นท์บนเขา มองผ่านต้นไม้ลงไปเห็นไฟเมือง
from blib import *
from mathutils import noise as mnoise
CAM=(0,-9.2,3.5);LOOK=(0,3,1.15)
def H_(x,y):
    z=.05*fbm(x,y,.5,1)+.012*fbm(x,y,2.5,2)
    if y>9.5:z-=((y-9.5)**1.35)*.34
    return z
def dome(x,y,w,d,h,c,rz=0,lit=0,ph=0,seed=0):
    a0=grp();m=mat(c,'fabric',rough=.7,var=.16,scale=3.5,emit=lit);dk=mat('#14161c','fabric',var=.1);pole=mat('#8d949c','metal',rough=.4)
    NU,NV=40,14;vs=[];fs=[]
    def P(u,v,k=1.0):
        a=u*2*math.pi;b=v*math.pi/2;r=math.cos(b)**.72;q=1+.035*math.cos(4*a)*math.sin(b*2)
        bil=1+.02*math.sin(2*math.pi*ph+a*3+seed)*math.sin(b*2)
        return(math.cos(a)*r*w/2*q*k*bil,math.sin(a)*r*d/2*q*k*bil,math.sin(b)**.82*h*k)
    for j in range(NV+1):
        for i in range(NU):vs.append(P(i/NU,j/NV))
    for j in range(NV):
        for i in range(NU):a=j*NU+i;b=j*NU+(i+1)%NU;fs.append((a,b,b+NU,a+NU))
    mesh(vs,fs,m,True)
    for u in(.125,.375,.625,.875):tube([P(u,j/14,1.012) for j in range(15)],.014,dk)
    tube([P(i/40,0,1.01) for i in range(40)],.028,dk,True)
    # ประตูโค้งด้านหน้า (-y) กับชายผ้าที่เปิดม้วนไว้
    vs=[];fs=[]
    for j in range(9):
        v=j/8*.66
        for i in range(9):
            u=.75+(i/8-.5)*.2*(1-(j/8)**2.2);vs.append(P(u,v,1.018))
    for j in range(8):
        for i in range(8):a=j*9+i;fs.append((a,a+1,a+10,a+9))
    mesh(vs,fs,mat('#ffb968','fabric',var=.25,scale=4,emit=lit*2.2) if lit else dk,True)
    tube([P(.75+(i/8-.5)*.2*(1-(i/8*0)**2),0,1.03) for i in(0,8)],.02,dk)
    for s in(-1,1):tube([P(.75+s*.1*(1-(j/8)**2.2),j/8*.66,1.03) for j in range(9)],.022,mat('#d8d4c8','fabric',var=0))
    p=P(.73,.34,1.08);cloth(p[0]-.14,p[1]-.03,p[2]+.18,.2,.52,m,ph,.09,1.5,seed)
    for a in(.6,.9,.1,.4):
        p=P(a,.42);q=(math.cos(a*2*math.pi)*w*.78,math.sin(a*2*math.pi)*d*.78,.0);tube([p,q],.006,mat('#b8b8a8','fabric',var=0));box(q[0],q[1],0,.035,.035,.09,pole,0,rot=(0,20,0))
    ball(0,0,h*1.02,.035,dk)
    endgrp(a0,(x,y,H_(x,y)),rz)
def ridge(x,y,w,l,h,c,rz=0,lit=0,ph=0,seed=0):
    a0=grp();m=mat(c,'fabric',rough=.75,var=.18,scale=3,emit=lit);dk=mat('#15171d','fabric',var=.1);po=mat('#8d949c','metal',rough=.4)
    NL,NS=14,10
    for s in(-1,1):
        vs=[];fs=[]
        for j in range(NL+1):
            v=j/NL;yy=(v-.5)*l;hh=h*(1-.05*math.sin(v*math.pi))
            for i in range(NS+1):
                u=i/NS;b=.04*math.sin(u*math.pi)*(1+.5*math.sin(2*math.pi*ph+v*5+seed+s))
                vs.append((s*(u*w/2-b),yy,hh*(1-u)-.3*b))
        for j in range(NL):
            for i in range(NS):a=j*(NS+1)+i;fs.append((a,a+1,a+NS+2,a+NS+1))
        mesh(vs,fs,m,True)
    y0=-l/2-.01
    mesh([(-w/2,y0,0),(w/2,y0,0),(0,y0,h)],[(0,1,2)],m)
    mesh([(-w/2,l/2,0),(w/2,l/2,0),(0,l/2,h)],[(0,1,2)],m)
    mesh([(-w*.26,y0-.012,0),(w*.2,y0-.012,0),(0,y0-.012,h*.82)],[(0,1,2)],mat('#ffb968','fabric',var=.2,emit=lit*2.2) if lit else dk)
    cloth(-w*.2,y0-.06,h*.72,w*.22,h*.66,m,ph,.1,1.5,seed+2)
    for s in(-1,1):
        yy=s*l/2;tube([(0,yy,0),(0,yy,h+.07)],.018,po);tube([(0,yy,h+.05),(0,yy+s*.8,0)],.006,mat('#b8b8a8','fabric',var=0))
        for q in(-1,1):tube([(q*w*.23,yy*.6,h*.54),(q*w*.82,yy*.95,0)],.006,mat('#b8b8a8','fabric',var=0));box(q*w*.82,yy*.95,0,.035,.035,.08,po,0)
    tube([(0,-l/2,h+.005),(0,0,h*.955),(0,l/2,h+.005)],.018,dk)
    endgrp(a0,(x,y,H_(x,y)),rz)
# กล่องจำนวนมาก (ไฟเมืองไกล ดาว) รวมเป็นรูปทรงเดียวต่อสี สร้างเร็วกว่าเรียก box ทีละกล่องมาก
_bk={}
def bk(x,y,z,w,d,h,m):
    V,F=_bk.setdefault(m,([],[]));i=len(V)
    V+=[(x+a*w/2,y+b*d/2,z+c*h) for a in(-1,1) for b in(-1,1) for c in(0,1)]
    F+=[tuple(i+q for q in f) for f in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(1,5,7,3),(0,2,6,4))]
def bk_done():
    for m,(V,F) in _bk.items():mesh(V,F,m)
    _bk.clear()
def build(ph=0,day=False):
    a2=2*math.pi*ph
    if day:scene(cam=CAM,look=LOOK,lens=30,sky=('#5a98d6','#d6e8ee',.9),exposure=-.05,seed=4)
    else:scene(cam=CAM,look=LOOK,lens=30,sky=('#0b1436','#4a5486',.85),exposure=.85,seed=4)
    r=random.Random(9)
    terrain(-22,22,-9,30,.3,H_,mat('#6b5238' if day else '#5c4734','concrete',var=.4,scale=1.3))
    clear=lambda x,y:((x/5.6)**2+((y-1.2)/5.2)**2)>1+.35*fbm(x,y,.8,5)
    grass(4200,(-13,13),(-5,13),H_,h=(.07,.2),seed=2,keep=clear,blades=8)
    grass(520,(-6,6),(-4,7),H_,('#66703c','#7a7440','#4e5c30'),h=(.03,.08),seed=3,keep=lambda x,y:fbm(x,y,.7,8)>.12,blades=7)
    for i in range(160):
        x,y=r.uniform(-7,7),r.uniform(-4.5,7);rock(x,y,H_(x,y),r.uniform(.015,.06),mat('#8a8478','concrete',var=.3),i)
    for i in range(420):
        x,y=r.uniform(-8,8),r.uniform(-4.8,8);z=H_(x,y)+.012;a=r.uniform(0,6.28);s=r.uniform(.03,.06)
        mesh([(x+math.cos(a)*s,y+math.sin(a)*s,z),(x-math.sin(a)*s*.45,y+math.cos(a)*s*.45,z+.008),(x-math.cos(a)*s,y-math.sin(a)*s,z),(x+math.sin(a)*s*.45,y-math.cos(a)*s*.45,z+.004)],[(0,1,2,3)],mat(r.choice(['#8a6a2a','#a8782e','#6a5024','#7a4a20']),'fabric',var=0))
    # เต็นท์หกหลัง
    dome(-4.3,3.4,2.5,2.3,1.45,'#c8682e',14,0,ph,1)
    ridge(-1.95,6.4,1.85,2.3,1.35,'#3f6a8a',8,0 if day else .06,ph,2)
    dome(1.5,6.9,2.4,2.2,1.35,'#6a8a44',-6,0,ph,3)
    ridge(4.55,4.1,2.0,2.4,1.45,'#b8a070',-22,0,ph,4)
    dome(5.3,.4,2.3,2.2,1.3,'#8a3c46',-38,0 if day else .028,ph,5)
    ridge(-5.0,.35,1.8,2.2,1.25,'#4a6e66',34,0,ph,6)
    # วงกองไฟ ถ่านแดง
    st=mat('#77736c','concrete',var=.45,scale=8);fx,fy=.15,.9
    for i in range(15):
        a=i/15*6.283;rock(fx+math.cos(a)*.72,fy+math.sin(a)*.72,.07,r.uniform(.13,.19),st,i+200,(1,1,.75))
    cyl(fx,fy,0,.62,.035,mat('#4a4440','concrete',var=.6,scale=14),seg=32)
    ch=mat('#1a1412','wood',var=.6,scale=6)
    for i,a in enumerate((.3,1.5,2.7,4.0,5.2)):
        tube([(fx+math.cos(a)*.52,fy+math.sin(a)*.52,.06),(fx-math.cos(a)*.05,fy-math.sin(a)*.05,.14+.02*i)],.055,ch)
        ball(fx+math.cos(a)*.53,fy+math.sin(a)*.53,.06,.056,mat('#b89a70','wood',var=.3),(1,1,1))
    if not day:
        for i in range(70):
            a=r.uniform(0,6.28);d=r.uniform(0,.36)**1.0;k=.5+.5*math.sin(a2+i*1.9)
            rock(fx+math.cos(a)*d,fy+math.sin(a)*d,.045,r.uniform(.014,.038),mat(r.choice(['#ff5a18','#ff8a2a','#d8380c']),'emit',emit=round(.4+2.2*k*k,1)),i,(1,1,.5))
        lamp(fx,fy,.34,10+3.5*math.sin(a2)+2*math.sin(2*a2+1),'#ff6a20',.22)
    else:
        for i in range(40):a=r.uniform(0,6.28);d=r.uniform(0,.4);rock(fx+math.cos(a)*d,fy+math.sin(a)*d,.045,r.uniform(.02,.05),mat('#b4b0a8','concrete',var=.3),i,(1,1,.4))
    # ขอนไม้นั่ง
    bark=mat('#453226','concrete',var=.55,scale=16);cut=mat('#c0a070','wood',var=.25,scale=14)
    for x,y,a,L in((-1.55,.7,78,1.5),(1.75,1.5,-64,1.45),(.35,2.55,4,1.6)):
        c,s=math.cos(math.radians(a)),math.sin(math.radians(a));p0=(x-c*L/2,y-s*L/2,.2);p1=(x+c*L/2,y+s*L/2,.2)
        V=[];F=[];NS,NL=28,24
        for j in range(NL+1):
            for i in range(NS):
                t=i/NS*6.283;k=.19*(1+.11*mnoise.noise(Vector((math.cos(t)*3.5,math.sin(t)*3.5,j*.11+x)))+.05*mnoise.noise(Vector((t*7,j*.9,x))));u=j/NL
                V.append((p0[0]+(p1[0]-p0[0])*u-s*math.cos(t)*k,p0[1]+(p1[1]-p0[1])*u+c*math.cos(t)*k,.2+math.sin(t)*k))
        for j in range(NL):
            for i in range(NS):q=j*NS+i;w=j*NS+(i+1)%NS;F.append((q,w,w+NS,q+NS))
        mesh(V,F,bark)
        for p,k in((p0,-1),(p1,1)):cyl(p[0],p[1],p[2],.188,.03,cut,rot=(0,90,a),seg=24);ring(p[0]+k*c*.016,p[1]+k*s*.016,p[2],.09,.006,bark,rot=(0,90,a))
    # ลังไม้กับแก้วเคลือบ
    wd=mat('#8a6238','wood',var=.4,scale=5)
    a0=grp()
    for k in range(3):box(0,-.28,.06+k*.16,.9,.03,.12,wd,.008);box(0,.28,.06+k*.16,.9,.03,.12,wd,.008)
    for sx in(-.43,.43):
        box(sx,0,0,.05,.6,.5,wd,.008)
    for k in range(5):box(-.37+k*.185,0,.5,.17,.64,.035,wd,.008)
    for x,y,c in((-.28,-.1,'#e8e4da'),(-.06,.12,'#3f6a9a'),(.16,-.14,'#e8e4da'),(.33,.1,'#c8c4ba')):
        cyl(x,y,.535,.065,.14,mat(c,'gloss',rough=.2,var=.15,scale=12),seg=18,bev=.008);ring(x,y,.675,.065,.008,mat('#22304a','gloss'),rot=(0,0,0));ring(x+.08,y,.605,.04,.01,mat(c,'gloss',rough=.2))
    cyl(.08,.14,.535,.1,.16,mat('#3a4450','metal',rough=.35,var=.3),seg=20,bev=.02);tube([(-.0,.14,.68),(.08,.14,.8),(.16,.14,.68)],.01,mat('#3a4450','metal'))
    endgrp(a0,(-2.35,-1.45,0),16)
    # ถังน้ำใบใหญ่บนขาตั้ง
    bl=mat('#2f6aa8','gloss',rough=.34,var=.18,scale=2);x,y=3.05,-.75
    for dx in(-.34,.34):
        for dy in(-.3,.3):box(x+dx,y+dy,0,.1,.1,.34,wd,.01)
    box(x,y,.34,.92,.8,.07,wd,.015)
    cyl(x,y,.41,.42,.95,bl,seg=40,bev=.06)
    for z in(.62,.9,1.14):ring(x,y,z,.424,.022,bl,rot=(0,0,0))
    cyl(x,y,1.36,.34,.07,mat('#22262c','gloss',rough=.5),seg=32,bev=.015);box(x,y,1.43,.14,.06,.04,mat('#22262c','gloss'),.01)
    tube([(x-.28,y-.34,.55),(x-.34,y-.5,.55)],.028,mat('#c8ccd0','metal',rough=.25));tube([(x-.34,y-.5,.56),(x-.34,y-.5,.47)],.02,mat('#c8ccd0','metal'));box(x-.33,y-.47,.58,.03,.1,.025,mat('#a83a30','gloss'),.006)
    cyl(x-.36,y-.56,0,.16,.22,mat('#b8bec6','metal',rough=.3,var=.3),r2=.2,seg=24);ring(x-.36,y-.56,.22,.2,.01,mat('#b8bec6','metal'),rot=(0,0,0))
    # กองฟืน
    for i,(dx,dz) in enumerate(((0,0),(.2,0),(.4,0),(.6,0),(.1,.16),(.3,.16),(.5,.16),(.2,.31),(.4,.31))):
        cyl(-3.9+dx,-.95,.1+dz,.095,.8,bark,rot=(90,0,r.uniform(-6,6)),seg=12);cyl(-3.9+dx,-1.36,.1+dz,.088,.02,cut,rot=(90,0,0),seg=16)
    # ของวางด้านหน้า: ตะเกียง ม้วนที่นอน เก้าอี้สนาม หินก้อนใหญ่
    mt=mat('#6a2c28','metal',rough=.45,var=.3);x,y=1.55,-1.55
    cyl(x,y,0,.13,.06,mt,seg=20,bev=.01);cyl(x,y,.06,.085,.2,mat('#ffc878','emit',emit=.5) if not day else mat('#cfe0e4','glass'),seg=20);cyl(x,y,.26,.12,.05,mt,r2=.05,seg=20)
    for q in range(4):a=q*1.571+.6;tube([(x+math.cos(a)*.1,y+math.sin(a)*.1,.05),(x+math.cos(a)*.1,y+math.sin(a)*.1,.27)],.007,mt)
    ring(x,y,.34,.085,.007,mt)
    if not day:lamp(x,y-.1,.45,5,'#ffb45e',.07)
    for x,y,a,c in((4.0,-1.9,24,'#3f6a52'),(4.15,-1.45,30,'#7a5a86')):
        cyl(x,y,.15,.15,.85,mat(c,'fabric',var=.2,scale=14),rot=(0,90,a),seg=24,bev=.03)
        for q in(-.24,.24):ring(x+q*math.cos(math.radians(a)),y+q*math.sin(math.radians(a)),.15,.152,.012,mat('#1c1c20','fabric'),rot=(0,90,a))
    a0=grp();al=mat('#aab2ba','metal',rough=.35);sl=mat('#2e5a6a','fabric',var=.2,scale=10)
    for sx in(-.25,.25):tube([(sx,-.22,0),(sx,.2,.46)],.016,al);tube([(sx,.22,0),(sx,-.2,.46),(sx,-.3,.86)],.016,al)
    box(0,0,.43,.52,.42,.03,sl,.01);box(0,-.27,.62,.52,.03,.22,sl,.01,rot=(14,0,0))
    endgrp(a0,(-.95,-.35,0),205)
    for x,y,s in((-4.7,-2.2,.28),(-4.3,-2.5,.14),(4.9,-2.7,.34),(5.4,-2.3,.18),(.9,-3.1,.11)):rock(x,y,s*.25,s,mat('#6e6a64','concrete',var=.45,scale=5),int(x*7+y*3),(1.2,1,.6))
    grass(130,(-6.5,-2.8),(-3.6,-1.2),H_,h=(.1,.32),seed=21,blades=12,phase=None);grass(130,(2.6,6.5),(-3.6,-1.4),H_,h=(.1,.32),seed=22,blades=12)
    grass(60,(-2.5,2.5),(-3.6,-2.4),H_,h=(.06,.16),seed=23,blades=8,keep=lambda x,y:fbm(x,y,1.1,3)>0)
    # ต้นไม้: สนกรอบภาพ พุ่มชายลาน เปิดช่องกลางให้เห็นเมือง
    cp=('#2c5438','#386440','#20402c') if day else ('#264a38','#305a42','#1a362a')
    P_=[pine(5.6,1.45,i,cp,n=1500) for i in range(4)];B=[bush(1.0,.75,900,.1,i,cp) for i in range(3)];L=[bush(1.3,1.0,1500,.12,10+i,cp,8,trunk=2.1) for i in range(2)]
    for x,y,s in((-7.6,2.0,1.15),(-6.4,4.9,.95),(-8.6,6.4,1.25),(-5.6,8.2,.8),(7.5,2.6,1.05),(6.7,6.0,.9),(8.9,7.4,1.3),(5.6,8.8,.75),(-10.8,3.4,1.2),(10.9,4.6,1.15),(-9.6,0,1.0),(9.4,-.2,.95)):
        inst(P_[r.randrange(4)],x,y,H_(x,y)-.1,s,r.uniform(0,6))
    for i in range(170):
        x=r.uniform(-24,24);y=r.uniform(9,26)
        if abs(x)<3.4+(y-9)*.45:
            if y>13:inst(P_[i%4],x,y,H_(x,y)-3.2,r.uniform(.3,.5),r.uniform(0,6))
            continue
        inst(P_[i%4],x,y,H_(x,y),r.uniform(.6,1.15),r.uniform(0,6))
    for i in range(46):
        x=r.choice((-1,1))*r.uniform(5.6,11);y=r.uniform(-1.5,10);inst(B[i%3],x,y,H_(x,y)+.25,r.uniform(.45,.85),r.uniform(0,6))
    for i in range(22):
        x=r.uniform(-8,8);y=r.uniform(9.3,11);
        if abs(x)>2.4:inst(B[i%3],x,y,H_(x,y)+.15,r.uniform(.4,.75),r.uniform(0,6))
    inst(L[0],-7.0,-.6,0,1.0,1.0);inst(L[1],7.2,-1.0,0,.95,2.2)
    # เขาไกลเป็นชั้น ๆ และเมืองข้างล่าง
    for k,(yy,zz,c) in enumerate(((120,-4,'#5c7a92' if day else '#1c2650'),(175,-1,'#88a4b8' if day else '#28346a'))):
        vs=[];fs=[];n=90
        for i in range(n+1):
            x=-150+300*i/n;t=min(1,abs(x+8)/80);top=zz-14+t*22+5*fbm(x,k*9,.045,3)+1.2*fbm(x,k,.2,4)
            vs+=[(x,yy,-70),(x,yy,top)]
        for i in range(n):a=i*2;fs.append((a,a+2,a+3,a+1))
        mesh(vs,fs,mat(c,'wall',var=.1,scale=.05,emit=.35 if day else .28))
    if day:
        for i in range(520):
            x=r.gauss(-2,16);y=r.uniform(62,112);z=-27+(y-62)*.16
            bk(x,y,z,r.uniform(.6,2),1,r.uniform(.5,1.9),mat(r.choice(['#e8e4da','#c8d0d8','#d8b8a0','#a8b8c8','#b86a50']),'wall',var=0,emit=.12))
        for i in range(260):
            x=r.gauss(-2,20);y=r.uniform(55,118);inst(B[i%3],x,y,-27+(y-55)*.16,r.uniform(1,2.4),r.uniform(0,6))
    else:
        cols=[('#ffb45e',5),('#ffd9a0',7),('#ffe8c8',4),('#a8d0ff',4),('#ff8a50',4)]
        for i in range(2200):
            y=r.uniform(56,116);x=r.gauss(-2,9 if i%3 else 22);z=-27+(y-58)*.17+r.uniform(0,.8);c,e=r.choice(cols)
            if i%5==0:x=-2+(y-85)*.55+r.gauss(0,.6)
            bk(x,y,z,.24,.2,.24 if i%11 else .55,mat(c,'emit',emit=e))
    bk_done()
    # สายหลอดไฟระหว่างต้นไม้
    tr=mat('#4a3426','wood',var=.4)
    posts=[(-5.0,2.0,3.05),(-.9,5.0,2.85),(4.0,2.4,3.0)]
    for x,y,z in posts:cyl(x,y,0,.07,z+.15,tr,seg=10)
    wire=mat('#14141a','fabric',var=0)
    for k,(p0,p1,s) in enumerate(((posts[0],posts[1],.6),(posts[1],posts[2],.65),(posts[2],(7.6,.4,2.9),.3),(posts[0],(-7.6,.6,3.0),.3))):
        pts=sag(p0,p1,s,28,.12*math.sin(a2+k*1.7));tube(pts,.008,wire)
        for i in range(2,27,3):
            x,y,z=pts[i];cyl(x,y,z-.06,.02,.055,wire,seg=8);ball(x,y,z-.095,.036,mat('#ffd9a0','emit',emit=.25 if day else 9),(1,1,1.3))
        if not day:
            for i in(5,14,23):x,y,z=pts[i];lamp(x,y-.05,z-.2,9,'#ffb45e',.08)
    # ราวตากผ้าขนหนู
    tube(sag((-6.3,1.6,1.7),(-4.9,2.0,1.75),.08,10),.007,wire)
    for i,c in enumerate(('#c8c4b4','#7a9ac0','#c87858')):cloth(-6.0+i*.45,1.62+i*.13,1.66,.34,.5,mat(c,'fabric',var=.15,scale=12),ph,.13,1.5,i*2)
    if day:
        lamp(8,-9,11,3.8,'#fff0d4',0,'SUN',look=(1,1,0));lamp(-5,-5,4,60,'#cfe2ff',4,'AREA',look=(0,2,0))
    else:
        rs=random.Random(8)
        for i in range(230):
            q=rs.uniform(.06,.14);bk(rs.uniform(-150,150),200,rs.uniform(5,75),q,q,q,mat('#dfe8ff','emit',emit=rs.choice((2,4,7))))
        bk_done()
        lamp(-10,4,9,1.5,'#8aa8f0',0,'SUN',look=(-4,7,2))
        lamp(-5,-6,5,110,'#6a80d8',4,'AREA',look=(0,2,0));lamp(1,8.6,3.5,240,'#7a94e8',3,'AREA',look=(0,3,0));lamp(7,0,4,60,'#8090e0',2,'AREA',look=(3,3,0))
        ball(-38,190,46,2.6,mat('#e8efff','emit',emit=2.6))
if __name__=='__main__':
    B=(80,92,480,200)
    run2('u_camp',build,B,[('fire',(.15,.9,.15)),('bulbL',(-.9,5.0,2.3)),('drum',(3.05,-.75,1.4)),('moon',(-38,190,46))],thr=7,feather=6)
