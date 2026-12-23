# อ่างเก็บน้ำเก่าบนเขา สันฝายแคบทอดเข้าไปในภาพ บันไดหินราวเหล็กลงด้านข้าง
from blib import *
from mathutils import noise as mnoise
CAM=(.55,-6.4,2.75);LOOK=(.0,6,1.25)
WZ=-.45   # ระดับน้ำ
def cx(y):return .2-.035*max(0,y)        # กลางสันฝาย
def bank(x,y):
    # ตลิ่งรอบอ่าง (ซ้ายและไกล) กับร่องน้ำต่ำด้านขวาของฝาย
    n=fbm(x,y,.22,3)
    if x>cx(y)+.6 and y<19.5:return -2.6+.25*n+max(0,x-7)*.55+max(0,y-13)*.28
    d=max(y-(19.5+2.2*n+.06*(x+6)**2*.3),(-x-(8.5+1.6*n-max(0,y-6)*.05)),x-9-n)
    z=WZ-1.2+min(max(d+.8,0)*.62,9)+(.16*n if d>0 else 0)
    if y>14:
        k=max(0,1-max(0,abs(x-(.55-.139*(y+6.4)))-3.2)/5)
        if k:z=z+k*min(0,WZ-.1+max(0,y-20)*.09+.2*n-z)
    return z
def build(ph=0,day=False):
    a2=2*math.pi*ph
    if day:scene(cam=CAM,look=LOOK,lens=28,sky=('#4f92d8','#cfe6ea',.95),exposure=-.05,seed=6)
    else:scene(cam=CAM,look=LOOK,lens=28,sky=('#0d1a44','#5670ac',1.0),exposure=1.45,seed=6)
    r=random.Random(12)
    terrain(-34,34,-9,48,.4,bank,mat('#4a4a30' if day else '#343a2e','concrete',var=.55,scale=1.4))
    # ผิวน้ำ
    box(-14,11,WZ-.02,29,30,.02,water_mat('#1c4a34' if day else '#040c16',.04 if day else .025,.028 if day else .022,1.5,ph),0)
    box(14,11,-2.42,26,30,.02,water_mat('#163428' if day else '#04090f',.08,.08,2.4,ph),0)
    # สันฝาย
    con=mat('#8e897c','concrete',var=.42,scale=2.4,rough=.85);con2=mat('#77736a','concrete',var=.5,scale=1.4);moss=mat('#44562c','fabric',var=.5,scale=9)
    y=-8.0;i=0
    while y<20:
        L=1.55;yy=y+L/2;x=cx(yy)
        box(x,yy,-.18,1.25,L-.035,.18,con,.03,rot=(0,0,r.uniform(-.5,.5)+(2.0 if yy>0 else 0)))
        box(x,yy,-2.7,1.0,L+.02,2.54,con2,.02,rot=(0,0,2.0 if yy>0 else 0))
        for s in(-1,1):box(x+s*.66,yy,-.25,.08,L-.06,.1,con2,.02,rot=(0,0,2.0 if yy>0 else 0))
        y+=L;i+=1
    for k in range(240):
        y=r.uniform(-5,17);x=cx(y)+r.choice((-1,1))*r.uniform(.42,.66);rock(x,y,.004,r.uniform(.015,.05),moss,k,(1,1.6,.22))
    for k in range(34):# คราบน้ำบนผนังฝายด้านน้ำ
        y=r.uniform(-4,17);box(cx(y)-.503,y,WZ-.02,.01,r.uniform(.1,.6),r.uniform(.08,.3),mat('#2c3424','concrete',var=.6,scale=6),0,rot=(0,0,2.0 if y>0 else 0))
    crack=mat('#3a3830','concrete',var=0)
    for k in range(16):
        y=r.uniform(-4,12);x=cx(y)+r.uniform(-.45,.45);p=[(x,y,.003)]
        for q in range(5):x+=r.uniform(-.09,.09);y+=r.uniform(.03,.14);p.append((x,y,.003))
        tube(p,.004,crack)
    # เสารั้วเก่า โซ่ขาดช่วง ฝั่งน้ำ
    ir=mat('#5a3a2c','metal',rough=.65,var=.5,scale=9)
    ys=[-2.2,.6,3.4,6.2,9,11.8,14.6]
    for k,y in enumerate(ys):
        x=cx(y)-.56;cyl(x,y,0,.035,.62,ir,seg=10);ball(x,y,.64,.05,ir)
        if k<len(ys)-1 and k not in(1,4):tube(sag((x,y,.56),(cx(ys[k+1])-.56,ys[k+1],.56),.2,14),.012,ir)
        elif k<len(ys)-1:tube([(x,y,.56),(x-.04,y+.4,.3),(x-.06,y+.5,.02)],.012,ir)
    # บันไดหินลงด้านขวา กับราวเหล็ก
    step=mat('#7e7a6e','concrete',var=.5,scale=3)
    sy=2.3;x0=cx(sy)+.66
    box(x0+.2,sy,-.2,.62,1.3,.18,con,.03)
    N=11
    for k in range(N):
        x=x0+.55+k*.29;z=-.02-(k+1)*.2
        box(x,sy+r.uniform(-.02,.02),z-.14,.34,1.2,.14,step,.03,rot=(0,r.uniform(-1.5,1.5),r.uniform(-2,2)))
        box(x,sy,-2.7,.29,1.1,z-.14+2.7,con2,.015)
        if k%3==1:rock(x,sy+r.uniform(-.5,.5),z+.005,.05,moss,k+400,(1.6,1.3,.2))
    for yy in(sy-.56,sy+.56):
        P0=(x0+.45,yy,.82);P1=(x0+.55+N*.29,yy,.82-(N)*.2-.05)
        tube([(x0+.05,yy,.0),(x0+.05,yy,.82),P0,P1],.028,ir)
        tube([(P0[0],yy,.4),(P1[0],yy,P1[2]-.42)],.016,ir)
        for k in range(1,N,3):x=x0+.55+k*.29;z=-.02-(k+1)*.2;cyl(x,yy,z,.022,(.82-(k+.6)*.2)-z,ir,seg=8)
    # ป้ายเตือนเก่า แผ่นเปล่า
    px_,py=cx(-.9)+.82,-.95;po=mat('#6a5a40','wood',var=.45,scale=8)
    box(px_,py,-1.4,.09,.09,2.75,po,.012,rot=(0,2,0))
    box(px_+.045,py-.07,.82,.66,.04,.44,mat('#d8d0b4','metal',rough=.7,var=.4,scale=5),.012,rot=(0,-4,-8))
    box(px_+.045,py-.093,.845,.6,.006,.39,mat('#8a3a2c','metal',rough=.65,var=.55,scale=6),0,rot=(0,-4,-8))
    box(px_+.045,py-.097,.88,.52,.006,.32,mat('#d8d0b4','metal',rough=.7,var=.4,scale=5),0,rot=(0,-4,-8))
    for q in(-.26,.26):ball(px_+.045+q,py-.11,1.04-q*.07,.016,ir)
    # กอกก ไหวตามลม
    reeds=[(-1.0,-2.7,70),(-1.35,-1.5,45),(-.95,1.7,35),(-3.9,-.2,60),(-4.4,.5,50),(-6.4,2.8,70),(-7.0,4.6,70),(-6.0,7.6,45),(-3.1,13.0,30),(-1.0,17.6,50),(-7.4,9.5,60),(-5.3,-1.9,80),(-6.3,-1.0,60)]
    rc=('#6a7a38','#87924a','#4e6030') if day else ('#3e5434','#566a42','#2c4028')
    for k,(x,y,n_) in enumerate(reeds):
        grass(1,(x,x),(y,y),lambda a,b:WZ,rc,(.35,.95),seed=k,blades=int(n_*1.3),spread=.3,phase=ph,amp=.055,w=.016)
        for q in range(n_//12):
            xx=x+r.uniform(-.25,.25);yy=y+r.uniform(-.2,.2);h=r.uniform(.75,1.1);sw=.09*math.sin(a2+xx*1.3+yy)
            tube([(xx,yy,WZ),(xx+sw*.4,yy,WZ+h*.6),(xx+sw,yy,WZ+h)],.008,mat('#6a7040','fabric',var=0));cyl(xx+sw,yy,WZ+h-.04,.024,.16,mat('#5a3a20','fabric',var=.3),seg=10)
    # ใบบัวและกิ่งไม้จม
    for k in range(70):
        cxx,cyy=r.choice(((-4.6,1.6),(-5.6,5.8),(-3.0,-2.4)));x=cxx+r.gauss(0,.55);y=cyy+r.gauss(0,.7)
        cyl(x,y,WZ,r.uniform(.07,.14),.006,mat(r.choice(['#2c5230','#3c6436','#46602c']),'gloss',rough=.45,var=.3),seg=14)
    dw=mat('#4a3e32','wood',var=.5,scale=7)
    tube([(-6.6,6.0,WZ-.1),(-5.2,6.6,WZ+.18),(-4.2,6.5,WZ+.5)],.07,dw);tube([(-5.2,6.6,WZ+.15),(-5.0,7.3,WZ+.6)],.035,dw)
    # หินตลิ่งและโคนฝาย
    st=mat('#6c6a62','concrete',var=.5,scale=3)
    for k in range(150):
        y=r.uniform(-3,19);x=cx(y)+r.uniform(.8,6.5)
        if abs(y-2.3)<1.1 and x<4.4:continue
        rock(x,y,bank(x,y),r.uniform(.08,.36),st,k)
    for k in range(150):
        if k%2:x=r.uniform(-9,6);y=18.6+2.2*fbm(x,19,.22,3)+.3*.06*(x+6)**2+r.uniform(-.5,.6)
        else:y=r.uniform(-4,18);x=-(8.5+1.6*fbm(-9,y,.22,3)-max(0,y-6)*.05)+r.uniform(-.5,.5)
        rock(x,y,WZ+r.uniform(-.1,.12),r.uniform(.1,.42),st,k+600)
    # พืชรกด้านขวาล่าง
    cp=('#2e5a36','#46743c','#22442c') if day else ('#284a36','#345a3e','#1c3628')
    B=[bush(1.0,.75,1000,.1,i,cp) for i in range(3)]
    for k in range(110):
        y=r.uniform(-4,17);x=cx(y)+r.uniform(1.0,9)
        if abs(y-2.3)<1.2 and x<4.6:continue
        inst(B[k%3],x,y,bank(x,y)+.15,r.uniform(.3,.75),r.uniform(0,6))
    for k,(x,y,s) in enumerate(((3.0,-1.4,.55),(3.9,-2.2,.8),(2.0,-2.9,.45),(4.5,.0,.7),(5.3,1.6,.9),(2.2,4.3,.5))):inst(B[k%3],x,y,-1.35 if y<0 else -1.7,s,k)
    grass(260,(1.2,6),(-3.5,1.2),bank,cp,h=(.25,.7),seed=5,blades=11,phase=ph,amp=.03)
    grass(500,(-15,12),(-2,30),bank,cp,h=(.12,.4),seed=6,keep=lambda x,y:bank(x,y)>WZ+.03,blades=9)
    # ป่ารอบอ่าง
    P_=[pine(5.0,1.45,i,cp,n=1100) for i in range(4)];L=[bush(1.5,1.3,1500,.15,20+i,cp,9,trunk=1.8) for i in range(3)]
    fc=('#4a7466','#5c8870','#3e6660') if day else ('#2c4462','#36527a','#243a58')
    PF=[pine(5.0,1.45,i+7,fc,'#2a3040',n=800) for i in range(3)];LF_=[bush(1.5,1.3,900,.2,30+i,fc,8,trunk=1.4) for i in range(2)]
    def moonway(x,y):return abs(x-(.55-.139*(y+6.4)))
    for k in range(1100):
        x=r.uniform(-34,34);y=r.uniform(-2,46);z=bank(x,y)
        if z<WZ+.12:continue
        if x>1 and y<20 and x<8:continue
        s=r.uniform(.3,.68)
        if y<9 and abs(x)<11:s*=.75
        if y>15 and moonway(x,y)<3.6+(y-15)*.06:
            if y<31:continue
            s=.3+(y-31)*.012
        far=y>27
        if k%3:inst((LF_[k%2] if far else L[k%3]),x,y,z-.3,s*.85,r.uniform(0,6))
        else:inst((PF[k%3] if far else P_[k%4]),x,y,z-.2,s*(1.2 if far else 1),r.uniform(0,6))
    for k in range(900):# พุ่มแน่นบนเนินไกลและเนินขวา
        if k%2:
            y=r.uniform(21,40);x=(.55-.139*(y+6.4))+r.uniform(-8,8)
            if y<31 and moonway(x,y)<3.4:continue
            inst(LF_[k%2] if k%3 else B[k%3],x,y,bank(x,y)-.1,r.uniform(.3,.65),r.uniform(0,6))
        else:
            x=r.uniform(4,17);y=r.uniform(3,26);z=bank(x,y)
            if z<WZ-1.6 and r.random()<.6:continue
            if k%8==0:inst(P_[k%4],x+3,y,bank(x+3,y)-.2,r.uniform(.3,.6),r.uniform(0,6))
            else:inst(B[k%3],x,y,z+.05,r.uniform(.3,.95),r.uniform(0,6))
    grass(420,(-7,1),(19.8,31),bank,cp,h=(.15,.45),seed=9,keep=lambda x,y:bank(x,y)>WZ+.02,blades=9,spread=.18,w=.03)
    for k in range(130):
        y=r.uniform(21.5,30);x=(.55-.139*(y+6.4))+r.uniform(-4,4);z=bank(x,y)
        if z<WZ:continue
        if k%3:rock(x,y,z,r.uniform(.08,.3),st,k+900)
        else:inst(B[k%3],x,y,z,r.uniform(.15,.35),r.uniform(0,6))
    for k in range(170):
        if k%2:x=r.uniform(-10,7);y=20.0+2.2*fbm(x,19,.22,3)+.018*(x+6)**2+r.uniform(0,.8)
        else:y=r.uniform(-2,20);x=-(9.3+1.6*fbm(-9,y,.22,3)-max(0,y-6)*.05)-r.uniform(0,.8)
        inst(B[k%3],x,y,max(bank(x,y),WZ)+.1,r.uniform(.4,1.0),r.uniform(0,6)) if not(y>15 and moonway(x,y)<3.6) else None
    # กิ่งไม้ใกล้กล้องมุมบน
    for k,(x,y,z,s) in enumerate(((-4.6,-1.6,4.1,.9),(-3.9,-1.2,4.45,.6),(4.7,-1.4,4.0,1.0),(3.8,-1.0,4.55,.55))):
        inst(B[k%3],x+.04*math.sin(a2+k),y,z,s,k*2)
    tube([(-6.5,-1.6,3.2),(-4.6,-1.6,4.0),(-3.4,-1.3,4.4)],.05,dw);tube([(6.4,-1.4,2.9),(4.7,-1.4,4.0),(3.4,-1.1,4.5)],.05,dw)
    # เขาไกล
    for k,(yy,zz,c) in enumerate(((70,5.5,'#5a7c8c' if day else '#17224a'),(110,13,'#8aaabc' if day else '#25336a'))):
        vs=[];fs=[];n=90
        for i in range(n+1):
            x=-110+220*i/n;t=min(1,abs(x+4)/46);top=zz*(.35+.65*t)+3.4*fbm(x,k*9,.05,3)+.9*fbm(x,k,.3,4)
            vs+=[(x,yy,-10),(x,yy,top)]
        for i in range(n):a=i*2;fs.append((a,a+2,a+3,a+1))
        mesh(vs,fs,mat(c,'wall',var=.14,scale=.12,emit=.25 if day else .22))
    if day:
        lamp(-8,-4,10,3.6,'#fff0d0',0,'SUN',look=(2,6,0));lamp(4,-5,5,60,'#d0e4ff',4,'AREA',look=(0,3,0))
    else:
        stars(200,160,16,62,120,seed=18)
        ball(-13.5,95,21.6,1.8,mat('#eef3ff','emit',emit=5.5));
        lamp(-9,14,9,1.9,'#9ab4f4',0,'SUN',look=(1,4,0))
        lamp(-4,-6,5,90,'#6a80d8',4,'AREA',look=(0,2,0));lamp(5,4,4,90,'#7890e0',3,'AREA',look=(2,5,-1));lamp(-6,12,5,220,'#7a94e8',5,'AREA',look=(-4,19,0))
if __name__=='__main__':
    run2('u_weir',build,(4,150,400,234),[('moon',(-13.5,95,21.6)),('moonrefl',(-2.2,13.8,-.45)),('sign',(1,-.9,1.0)),('stairs',(3,2.3,-1))],thr=7,feather=6)
