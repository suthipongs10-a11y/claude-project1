# ด่านป่าไม้ตีนเขา ตอนเช้ามืด: ไม้กั้นยกขึ้น ป้อมไม้กับสมุดเล่มใหญ่ ทางดินโค้งขึ้นเขาเข้าหมอก
from blib import *
from mathutils import noise as mnoise
CAM=(0,-8.4,2.55);LOOK=(0,3,1.95)
def road(y):return .1+max(0,y-2)**2*.036-max(0,y-10)**2*.03        # กลางถนน
def H_(x,y):
    d=abs(x-road(y));up=max(0,y-6)**1.25*.12
    z=up+.05*fbm(x,y,.45,4)+.012*fbm(x,y,3,2)
    if d>2.1:z+=min(d-2.1,8)*.1*min(1,max(0,y-1)/6)
    if d<1.25 and y<20:z-=.035+.035*math.exp(-((d-.62)/.16)**2)-.0
    return z
def build(ph=0,day=False):
    a2=2*math.pi*ph
    if day:scene(cam=CAM,look=LOOK,lens=31,sky=('#5b9ada','#d8e8ec',.95),exposure=-.1,seed=8)
    else:scene(cam=CAM,look=LOOK,lens=31,sky=('#2c4a84','#dca89c',1.1),exposure=1.2,seed=8)
    r=random.Random(23)
    terrain(-26,26,-9,40,.28,H_,mat('#44502e' if day else '#38442e','concrete',var=.55,scale=1.5))
    # ทางดิน
    vs=[];fs=[];N=180;M=10
    for j in range(N+1):
        y=-9+32*j/N
        for i in range(M+1):
            u=i/M*2-1;w=1.35*(1+.1*fbm(y,u,.6,7));x=road(y)+u*w;vs.append((x,y,H_(x,y)+.015*(1-u*u)+.008))
    for j in range(N):
        for i in range(M):a=j*(M+1)+i;fs.append((a,a+1,a+M+2,a+M+1))
    mesh(vs,fs,mat('#8a6444' if day else '#7a5a42','concrete',var=.45,scale=2.6),True)
    for s in(-.62,.62):
        tube([(road(y)+s+.04*fbm(y,s,1,3),y,H_(road(y)+s,y)+.0) for y in[-9+i*.4 for i in range(70)]],.06,mat('#5c432f','concrete',var=.4,scale=5))
    for i in range(650):
        y=r.uniform(-6,14);x=road(y)+r.uniform(-1.4,1.4);rock(x,y,H_(x,y)+.012,r.uniform(.008,.035),mat(r.choice(['#8a7a68','#6a5a4a','#a08c70']),'concrete',var=.2),i)
    cp=('#3a6838','#54823c','#2c5430') if day else ('#2c4a40','#3a5c48','#203a34')
    off=lambda x,y,m=1.6:abs(x-road(y))>m
    grass(5200,(-15,15),(-5.5,20),H_,cp,h=(.07,.22),seed=3,keep=lambda x,y:off(x,y,1.4) and not(-5.6<x<-1.7 and -1<y<2.2),blades=8)
    grass(130,(-6,6),(-5,9),H_,cp,h=(.04,.1),seed=4,keep=lambda x,y:abs(x-road(y))<.3,blades=8)
    grass(240,(-9,9),(-4.5,6),H_,('#5a6a3a','#76804a','#44582e'),h=(.2,.5),seed=5,keep=lambda x,y:off(x,y,1.8) and not(-6<x<-1.5 and -1.5<y<2.6) and fbm(x,y,.7,2)>.15,blades=13,phase=ph,amp=.02)
    if day:
        for i in range(260):
            x=r.uniform(-8,8);y=r.uniform(-4,8)
            if off(x,y,1.7):ball(x,y,H_(x,y)+r.uniform(.08,.2),r.uniform(.012,.022),mat(r.choice(['#f0e060','#f4f0e8','#c884c0']),'wall',var=0))
    # ป่า
    P_=[pine(6.0,1.6,i,cp,n=1300) for i in range(4)];L=[bush(1.5,1.35,1700,.14,20+i,cp,9,trunk=2.2) for i in range(3)];B=[bush(.9,.7,800,.1,i,cp) for i in range(3)]
    haze=('#7c9ca4','#90acac','#6c8c98') if day else ('#5a688c','#6a769c','#4c5a7e')
    PF=[pine(6.0,1.7,i+9,haze,'#40455c',n=800) for i in range(3)];LF_=[bush(1.7,1.5,1000,.24,40+i,haze,8,trunk=1.6) for i in range(2)]
    for k in range(850):
        x=r.uniform(-30,30);y=r.uniform(4,38)
        if abs(x-road(y))<2.6+.09*y:continue
        if x<-1.5 and y<7:continue
        if 2<x<7.5 and y<6:continue
        z=H_(x,y)-.15;far=y>19
        if far:inst((PF[k%3] if k%3 else LF_[k%2]),x,y,z,r.uniform(.45,.8),r.uniform(0,6))
        elif k%3==0:inst(P_[k%4],x,y,z,r.uniform(.45,.85),r.uniform(0,6))
        else:inst(L[k%3],x,y,z-.3,r.uniform(.45,.85),r.uniform(0,6))
    for k in range(70):# ปลายทางถนนหายเข้าป่า
        x=road(20)+r.uniform(-7,7);y=r.uniform(27,36);inst(PF[k%3],x,y,H_(x,y)-.2,r.uniform(.5,.9),k)
    for k in range(380):
        y=r.uniform(-1,22);x=road(y)+r.choice((-1,1))*r.uniform(2.0,7)
        if (-6.5<x<-1.4 and -2<y<4.5) or (1.6<x<7 and -2<y<4):continue
        inst(B[k%3],x,y,H_(x,y)+.08,r.uniform(.25,.8),r.uniform(0,6))
    for x,y,s in((-8.6,1.0,1.15),(-9.4,4.5,1.25),(-6.8,6.4,1.0),(8.6,2.0,1.1),(9.8,5.5,1.3),(7.4,7.6,.95),(-11,-1,1.2),(10.6,-.6,1.15)):inst(L[r.randrange(3)],x,y,H_(x,y)-.3,s,r.uniform(0,6))
    for x,y,s in((-6.0,5.0,.85),(-5.0,8.0,1.0),(6.9,6.2,.9),(-3.4,9.6,.8),(5.0,9.4,1.0)):inst(P_[r.randrange(4)],x,y,H_(x,y)-.1,s,r.uniform(0,6))
    # เขาไกล
    for k,(yy,zz,c) in enumerate(((60,12,'#6a8c96' if day else '#46527c'),(95,22,'#96b4bc' if day else '#6a6c92'))):
        vs=[];fs=[];n=90
        for i in range(n+1):
            x=-100+200*i/n;t=min(1,abs(x-9)/40);top=zz*(.5+.5*t if k==0 else 1-.45*t)+3.4*fbm(x,k*9,.05,3)+1.1*fbm(x,k,.3,4)
            vs+=[(x,yy,-10),(x,yy,top)]
        for i in range(n):a=i*2;fs.append((a,a+2,a+3,a+1))
        mesh(vs,fs,mat(c,'wall',var=.14,scale=.14,emit=.3 if day else .3))
    # หมอกเช้าเป็นชั้น ๆ
    mc,em=('#e8f0f0',.9) if day else ('#8c9cc8',.9)
    for k,(yy,zz,w,h,a) in enumerate(((12.5,3.0,30,3.0,.26),(19,4.6,44,3.6,.45),(28,6.0,60,5.0,.6),(45,6,100,8,.75))):
        mist_card(road(min(yy,14))*.3,yy,zz,w,h,mc,a*(.45 if day else 1),em,k+2)
    # ป้อมยามไม้
    wd=mat('#8a6440','wood',var=.4,scale=3);wd2=mat('#6a4a30','wood',var=.45,scale=4);trim=mat('#3f6050','wood',var=.3,scale=4);tin=mat('#7a8a90','metal',rough=.5,var=.45,scale=3)
    a0=grp()
    box(0,0,0,2.7,1.9,.2,mat('#77736a','concrete',var=.4),.02)
    # ผนังหลังและข้าง
    for i in range(14):box(-1.17+i*.18,.72,.2,.17,.07,2.2,wd if i%3 else wd2,.008)
    for s in(-1,1):
        for i in range(8):box(s*1.2,-.62+i*.19,.2,.07,.18,2.2 if s<0 else 1.0,wd if i%3 else wd2,.008)
    box(1.2,.72,.2,.1,.1,2.2,trim);box(1.2,-.72,.2,.1,.1,2.2,trim);box(-1.2,-.72,.2,.1,.1,2.2,trim)
    for i in range(14):box(-1.17+i*.18,-.74,.2,.17,.07,.86,wd if i%2 else wd2,.008)
    box(0,-.86,1.05,2.62,.42,.08,mat('#9a7048','wood',var=.3,scale=3),.012)
    for x in(-1.0,1.0):box(x,-.84,.84,.06,.28,.22,wd2,.006,rot=(38,0,0))
    box(0,-.78,2.3,2.5,.12,.14,trim);box(0,-.79,1.0,2.5,.05,.08,trim)
    # หลังคาสังกะสี
    for i in range(22):cyl(-1.47+i*.14,-.14,2.55,.058,2.25,tin if i%6 else mat('#8a5c44','metal',rough=.6,var=.5,scale=6),rot=(101,0,0),seg=10)
    box(0,-1.22,2.29,3.1,.06,.09,trim,.008);box(0,.93,2.71,3.1,.08,.1,trim,.008)
    # ในป้อม: ชั้น กระติก เสื้อกันฝนแขวน วิทยุ ปฏิทินไม่มีตัวอักษร
    box(.55,.62,1.55,1.0,.22,.04,wd2,.006)
    cyl(.25,.62,1.59,.09,.3,mat('#a8382c','gloss',rough=.3),seg=20,bev=.015);cyl(.25,.62,1.89,.07,.06,mat('#c8ccd0','metal'),seg=20)
    box(.75,.62,1.59,.34,.16,.2,mat('#2c3438','gloss',rough=.5),.02);tube([(.88,.62,1.79),(.98,.62,2.1)],.008,mat('#aab0b6','metal'));cyl(.66,.53,1.69,.05,.02,mat('#8a9096','metal'),rot=(90,0,0),seg=16)
    box(-.55,.67,1.45,.5,.03,.6,mat('#e0d8c4','wall',var=.15,scale=8),.004);box(-.55,.65,1.9,.5,.02,.15,mat('#4a7a5a','wall',var=.2),0)
    for i in range(1,5):box(-.55,.648,1.45+i*.09,.44,.004,.006,mat('#77705e','wall',var=0),0)
    for i in range(1,6):box(-.78+i*.077,.648,1.5,.006,.004,.36,mat('#77705e','wall',var=0),0)
    cloth(-.95,.6,1.95,.36,1.0,mat('#35544a','fabric',var=.25,scale=9),0,.02,2,3);ball(-.95,.6,1.97,.05,wd2)
    stool(.55,.0,'#b84a34',h=.55,z=.2)
    # สมุดเล่มใหญ่กางอยู่บนเคาน์เตอร์ มีแต่เส้นบรรทัด
    pg=mat('#f0e8d0','wall',var=.07,scale=10);ink=mat('#7a8296','wall',var=0)
    box(.05,-.89,1.13,1.02,.38,.025,mat('#5a2c28','fabric',var=.3,scale=8),.006,rot=(12,0,0))
    a1=grp()
    for s in(-1,1):
        box(s*.245,0,0,.47,.34,.035,pg,.012,rot=(0,s*-3,0))
        for i in range(8):box(s*.245,-.135+i*.038,.038+.002,.4,.004,.002,ink,0)
        box(s*.245-.11,0,.039,.004,.29,.002,mat('#b86858','wall',var=0),0)
    box(0,0,.0,.02,.34,.05,mat('#c8bea0','wall',var=0),0)
    e=endgrp(a1,(.05,-.91,1.165),0);e.rotation_euler=(math.radians(16),0,0)
    tube([(.62,-1.0,1.14),(.78,-.83,1.14)],.011,mat('#2a3a6a','gloss'));mug(-.72,-.9,1.13,'#d8d0bc',.06)
    # โคมที่เสาป้อม
    fl=1+.14*math.sin(a2*2)*math.sin(a2*3+1)
    lx,ly,lz=-.6,-1.0,2.0
    tube([(lx,-.8,2.3),(lx,ly,2.24),(lx,ly,2.14)],.012,mat('#23262a','metal'))
    cyl(lx,ly,2.08,.14,.07,mat('#2f4a40','metal',rough=.4),r2=.05,seg=20);ball(lx,ly,2.03,.065,mat('#ffc878','emit',emit=(6 if day else 34*fl)));cyl(lx,ly,1.9,.06,.03,mat('#23262a','metal'),seg=14)
    for q in range(4):a=q*1.571+.4;tube([(lx+math.cos(a)*.075,ly+math.sin(a)*.075,2.1),(lx+math.cos(a)*.075,ly+math.sin(a)*.075,1.91)],.005,mat('#23262a','metal'))
    if not day:lamp(lx,ly-.08,1.92,34*fl,'#ffa84e',.08);lamp(.2,-.1,2.15,16*fl,'#ffb060',.2)
    endgrp(a0,(-3.6,.4,H_(-3.6,.4)-.08),14)
    # ไม้กั้นยกขึ้น
    iron=mat('#4a5058','metal',rough=.5,var=.4);red=mat('#b83a2e','gloss',rough=.4,var=.25);white=mat('#e8e4da','gloss',rough=.4,var=.25)
    bx,by=road(1.5)-1.75,1.5;bz=H_(bx,by)
    box(bx,by,bz-.1,.3,.3,1.25,white,.02);box(bx,by,bz+.55,.31,.31,.3,red,.02)
    ang=math.radians(66);px0,pz0=bx,bz+1.08;n=13;L=4.1
    for i in range(-2,n):
        a=i*L/n;b=(i+1)*L/n;c,s=math.cos(ang),math.sin(ang)
        tube([(px0+c*a,by-.2,pz0+s*a),(px0+c*b,by-.2,pz0+s*b)],.055,red if i%2 else white)
    box(px0-math.cos(ang)*.72,by-.2,pz0-math.sin(ang)*.72-.14,.28,.2,.28,iron,.03);cyl(px0,by-.2,pz0,.07,.14,iron,rot=(90,0,0),seg=16)
    ox,oy=road(1.5)+1.75,1.5;oz=H_(ox,oy);box(ox,oy,oz-.1,.14,.14,.9,iron,.02);box(ox,oy,oz+.8,.3,.16,.08,iron,.01)
    # เสาธง ผืนผ้าเขียวเรียบ
    fx,fy=-5.55,1.5;fz=H_(fx,fy)
    cyl(fx,fy,fz,.035,3.9,mat('#c8ccd0','metal',rough=.3),seg=12);ball(fx,fy,fz+3.92,.06,mat('#d8b860','metal'))
    V=[];F=[];NX,NY=18,8
    for j in range(NY+1):
        for i in range(NX+1):
            u=i/NX;v=j/NY;w=math.sin(u*8-a2+v*1.5)*.11*u
            V.append((fx+.04+u*.95+.03*w,fy+w,fz+3.86-v*.6-.14*u*u-.03*math.sin(u*9-a2)*u))
    for j in range(NY):
        for i in range(NX):q=j*(NX+1)+i;F.append((q,q+1,q+NX+2,q+NX+1))
    mesh(V,F,mat('#3f7a50','fabric',var=.12,scale=6),True)
    # ป้ายประกาศ กระดาษเปล่า
    nx,ny=3.55,1.25;nz=H_(nx,ny)
    a0=grp()
    for x in(-.82,.82):box(x,0,-.2,.1,.1,2.0,wd2,.012)
    box(0,0,.75,1.62,.07,1.02,mat('#5a3e28','wood',var=.4),.012);box(0,-.04,.81,1.5,.02,.9,mat('#9a7a50','concrete',var=.45,scale=18),0)
    for i,(x,z,w,h,c) in enumerate(((-.48,1.2,.34,.42,'#e4e0d2'),(-.07,1.13,.3,.4,'#d8e0cc'),(.34,1.24,.36,.32,'#e8e0c0'),(-.3,.87,.38,.26,'#dce0e6'),(.45,.86,.28,.34,'#e4e0d2'))):
        box(x,-.058-i*.001,z-.02,w,.005,h,mat(c,'wall',var=.12,scale=9),0,rot=(0,r.uniform(-5,5),0))
        for q in(-.3,.3):ball(x+q*w,-.066,z+h-.06,.014,mat(('#a83a30','#3a5a8a')[i%2],'gloss'))
    for s in(-1,1):box(s*.45,0,1.84,.98,.3,.05,mat('#3f6050','wood',var=.35),.008,rot=(0,s*16,0))
    endgrp(a0,(nx,ny,nz),-14)
    # ม้านั่ง จักรยาน โอ่งน้ำ กรวย
    bx,by=2.9,-.45;bz=H_(bx,by)
    a0=grp()
    for k in range(3):box(0,-.17+k*.17,.46,1.5,.15,.05,wd,.008)
    for k in range(2):box(0,.3,.7+k*.17,1.5,.04,.12,wd,.008)
    for x in(-.62,.62):
        for y in(-.17,.17):box(x,y,0,.08,.08,.46,wd2,.006)
        box(x,.3,.0,.07,.05,1.0,wd2,.006)
    cyl(.35,-.05,.51,.055,.26,mat('#4a7a9a','gloss',rough=.3),seg=16,bev=.01);cyl(.35,-.05,.77,.04,.04,mat('#c8ccd0','metal'),seg=12)
    cloth(-.42,-.27,.52,.3,.34,mat('#c8b48a','fabric',var=.25,scale=12),ph,.05,2,1)
    endgrp(a0,(bx,by,bz),-12)
    a0=grp();bicycle(0,0,'#3a5a46',1);box(-.55,0,.66,.34,.2,.03,iron,.006);box(.42,0,.95,.26,.22,.18,mat('#7a5a38','wood',var=.5,scale=16),.03)
    e=endgrp(a0,(4.75,.35,H_(4.75,.35)-.02),-24);e.rotation_euler=(math.radians(-6),0,math.radians(-24))
    jar=mat('#7a4a30','gloss',rough=.32,var=.4,scale=3)
    for x,y,s in((-5.35,-.7,1.0),(-4.9,-1.05,.7)):
        z=H_(x,y);ball(x,y,z+.28*s,.3*s,jar,(1,1,1.05));cyl(x,y,z+.52*s,.17*s,.08*s,jar,r2=.2*s,seg=24);cyl(x,y,z+.6*s,.19*s,.04*s,wd2,seg=24)
    for x,y in((-1.55,-.7),(2.0,3.1)):
        z=H_(x,y);box(x,y,z,.34,.34,.04,mat('#2a2c30','gloss'),.01);cyl(x,y,z+.04,.13,.5,mat('#e8682a','gloss',rough=.5,var=.25),r2=.025,seg=20);cyl(x,y,z+.24,.084,.08,white,r2=.064,seg=20)
    # หินป้ายกิโลเมตรเปล่า
    mx,my=2.05,-2.0;z=H_(mx,my);box(mx,my,z-.05,.34,.2,.46,white,.06);box(mx,my-.102,z+.28,.3,.004,.09,mat('#d8a830','gloss',var=.3),0)
    for x,y,s in((-2.2,-2.6,.3),(-1.9,-2.9,.16),(3.5,-2.4,.26),(-6.5,-2.2,.45),(6.6,-1.6,.5),(5.9,-2.6,.2)):rock(x,y,H_(x,y)+s*.2,s,mat('#77746c','concrete',var=.5,scale=4),int(x*9))
    for k,(x,y,s) in enumerate(((-6.8,-2.9,.75),(6.9,-2.7,.8),(-7.6,-1.2,1.0),(7.6,-.2,1.0),(5.9,3.6,.7),(-6.4,3.3,.8))):inst(B[k%3],x,y,H_(x,y)+.2,s,k)
    if day:
        lamp(-8,-9,11,3.9,'#fff0d4',0,'SUN',look=(1,1,0));lamp(5,-5,4,55,'#d0e2ff',4,'AREA',look=(0,1,1))
    else:
        lamp(10,6,3.6,1.1,'#ffb496',0,'SUN',look=(0,3,1.4))
        lamp(-3,-6,6,170,'#7088d8',5,'AREA',look=(0,2,0));lamp(7,-3,4,70,'#8898e0',3,'AREA',look=(3,1,0));lamp(2,8,5,160,'#8ca0e0',4,'AREA',look=(0,14,0))
        stars(30,200,40,70,140,seed=3)
if __name__=='__main__':
    run2('u_gate',build,(20,40,330,250),[('lamp',(-3.9,-.7,2.0)),('flag',(-5.0,1.5,3.5)),('roadfar',(2.5,14,2))],thr=7,feather=6)
