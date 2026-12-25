# ชิ้นส่วนซีซั่น 8 อำเภอในหุบเขาคืนก่อนงานโคม: โคมกระดาษ กออ้อย สมุดทะเบียนเล่มหนา รังผึ้ง รถกระบะขนโคม หน้าอำเภอไม้สองชั้น ปล่องควัน แผงตลาด
from u_s37lib import *
from u_s29lib import gbook,gstack,spines
LC=('#ff9a34','#ff7e2c','#ffae48','#f86c34','#ffbc5c')
def lant(x,y,z,s=1.0,c='#ff9a34',e=1.6,sw=0,pw=0,top=0,shape=0):
    # โคมกระดาษจีบ z = กลางโคม top = ปลายเชือกบน (0 = ไม่มีเชือก)
    x2=x+sw;R=.17*s;m=mat(c,'emit',emit=round(e*.46,2));rb=mat('#7a4a22','wood',var=.2)
    P=((-1,.42),(-.7,.82),(-.2,1.0),(.35,.98),(.75,.70),(1,.44)) if shape==0 else ((-1,.80),(-.5,.92),(0,.95),(.5,.92),(1,.80))
    loft([(z+h*.21*s,x2,y,R*r,R*r,.045,14,0) for h,r in P],m,56)
    for h,r in(P[0],P[-1]):ring(x2,y,z+h*.21*s,R*r,.010*s,rb,rot=(0,0,0))
    [ring(x2,y,z+h*.21*s,R*r*1.03,.0035*s,rb,rot=(0,0,0)) for h,r in P[1:-1]];tube([(x2,y,z-.22*s),(x2+sw*.2,y,z-.36*s)],.008*s,mat('#c8402e','fabric',var=.1))
    if top:tube([(x,y,top),(x2,y,z+.22*s)],.004,mat('#2a2018','fabric',var=0))
    if pw:lamp(x2,y-.24*s,z-.1*s,pw,'#ffb45e',.12)
def lrow(p0,p1,n,ph=0,seed=0,s=.8,e=1.6,pw=0,sg=.35,drop_=.30,skip=()):
    # ราวโคมจากจุดหนึ่งไปอีกจุด แกว่งตามลม
    P=sag(p0,p1,sg,n+1);tube(P,.006,mat('#1c1814','fabric',var=0))
    for i in range(1,n+1):
        if i in skip:continue
        x,y,z=P[i];lant(x,y,z-drop_,s*(1-.12*((i+seed)%3==0)),LC[(i*2+seed)%5],e*(1+.10*math.sin(math.tau*ph*2+i*2.1)),.03*math.sin(math.tau*ph+i*.8+seed),pw if i%2==0 else 0,z,(i+seed)%2)
def cane1(seed=0,h=2.7,c=('#4a6a2c','#5c7c34','#3a5824','#72883e')):
    r=random.Random(seed);ms=[mat(q,'fabric',var=0) for q in c]+[mat('#7a7a3e','gloss',rough=.5,var=.35,scale=6),mat('#5a4a34','gloss',rough=.5,var=.3,scale=6)];vs=[];fs=[];mi=[]
    for k in range(6):
        a=r.uniform(0,6.28);d=r.uniform(.02,.24);bx,by=math.cos(a)*d,math.sin(a)*d;H=h*r.uniform(.72,1.0);lx,ly=r.uniform(-.16,.16),r.uniform(-.14,.14);sw=.022;q=len(vs)
        for j in range(9):
            t=j/8;[vs.append((bx+lx*t+math.cos(b)*sw*(1.12 if j%2 else 1),by+ly*t+math.sin(b)*sw*(1.12 if j%2 else 1),H*.8*t)) for b in[i*math.tau/6 for i in range(6)]]
        for j in range(8):
            for i in range(6):b=(i+1)%6;fs.append((q+j*6+i,q+j*6+b,q+(j+1)*6+b,q+(j+1)*6+i));mi.append(4+(j%4==0))
        for l in range(11):
            t=.35+.65*l/10;z=H*.8*t+.0;aa=r.uniform(0,6.28);L=r.uniform(.7,1.15);ux,uy=math.cos(aa),math.sin(aa);px_,py=-uy,ux;w=.030;p=[(bx+lx*t,by+ly*t,z)];up=r.uniform(.45,.8)
            for s in(.35,.7,1.0):p.append((bx+lx*t+ux*L*s*.75,by+ly*t+uy*L*s*.75,z+L*(up*s*1.6-1.35*s*s)))
            q=len(vs)
            for i,(X,Y,Z) in enumerate(p):ww=w*(1,.95,.6,.05)[i];vs.extend(((X-px_*ww,Y-py*ww,Z),(X+px_*ww,Y+py*ww,Z)))
            k_=r.randrange(4)
            for i in range(3):fs.append((q+i*2,q+i*2+1,q+i*2+3,q+i*2+2));mi.append(k_)
    return drop(mesh(vs,fs,ms,False,mi))
def canes(P,ph=0,seed=0,h=2.7,amp=2.2,z=0,c=('#4a6a2c','#5c7c34','#3a5824','#72883e')):
    # P = รายการตำแหน่ง (x,y)
    K=[cane1(seed+i,h,c) for i in range(5)];r=random.Random(seed)
    for i,(x,y) in enumerate(P):
        o=inst(K[i%5],x,y,z,r.uniform(.86,1.14),r.uniform(0,6.28));o.rotation_mode='XYZ';o.rotation_euler=(math.radians(amp*math.sin(math.tau*ph+x*.7)*.5),math.radians(amp*math.sin(math.tau*ph+x*.7+y*.4)),o.rotation_euler[2])
def hive(x,y,rz=0,c='#c8b48a',s=1.0,n=1,z0=0):
    k=grp();wd=mat('#5a4030','wood',rough=.6,var=.35);b=mat(c,'wood',rough=.55,var=.28,scale=4);tn=mat('#a8b0a8','metal',rough=.45,var=.3);[box(p*.17,q*.20,0,.045,.045,.30,wd,.005) for p in(-1,1) for q in(-1,1)];box(0,0,.28,.46,.54,.04,wd,.006)
    for i in range(n):z=.32+i*.27;box(0,0,z,.42,.50,.255,b,.010);box(0,-.255,z+.15,.12,.015,.030,mat('#2a1c14','wood',var=.2),.004)
    box(0,-.27,.33,.36,.012,.022,mat('#120c08','wood',var=0),0);box(0,-.34,.31,.40,.16,.018,wd,.004);box(0,0,.32+n*.27,.48,.56,.05,tn,.008);ball(.06,.03,.40+n*.27,.07,mat('#8a8478','concrete',var=.3),(1.4,1,.6));return endgrp(k,(x,y,z0),rz,s)
def bees(n,ph,xr,yr,zr,seed=0,s=.011):
    r=random.Random(seed);m=mat('#ffd070','emit',emit=.9)
    for i in range(n):a=r.uniform(0,6.28);R=r.uniform(.05,.35);w=r.choice((1,2,-1,-2));t=math.tau*ph*w+a;x,y,z=r.uniform(*xr),r.uniform(*yr),r.uniform(*zr);ball(x+math.cos(t)*R,y+math.sin(t)*R*.6,z+.10*math.sin(t*2+i),s,m,(1.5,1,1))
def pickup(x,y,rz=0,c='#b8743a',head=0,s=1.0,seed=0,load=None):
    # กระบะเก่า หัวไป -y คืนจุดบนกระบะผ่าน load(ฟังก์ชันวางของในกรอบท้ายรถ)
    k=grp();p=mat(c,'gloss',rough=.38,var=.30,scale=2);dk=mat('#16181b','gloss',rough=.45,var=.1);gl=mat('#1c2c34','gloss',rough=.06,var=0);st=mat('#a8b0b2','metal',rough=.3,var=.3);rb=mat('#141518','fabric',var=.15)
    box(0,-1.62,.50,1.62,1.25,.46,p,.07);box(0,-1.60,.90,1.52,1.10,.16,p,.06);box(0,-.62,.50,1.62,.95,.62,p,.05);loft([(1.05,0,-.60,.98,.66,0,1,0)],p) if 0 else 0
    vs=[(-.78,-1.12,1.08),(.78,-1.12,1.08),(.78,-.16,1.08),(-.78,-.16,1.08),(-.66,-.80,1.66),(.66,-.80,1.66),(.66,-.20,1.66),(-.66,-.20,1.66)];mesh(vs,[(4,5,6,7),(2,3,7,6)],p);mesh(vs,[(0,1,5,4),(1,2,6,5),(3,0,4,7)],gl);[tube([vs[a],vs[b]],.030,p) for a,b in((0,4),(1,5),(2,6),(3,7),(4,5),(5,6),(7,4),(0,1))];box(0,-.50,1.65,1.36,.66,.05,p,.02)
    [tube([(-.35+i*.42,-1.13,1.10),(-.20+i*.42,-.98,1.36)],.008,dk) for i in range(2)]
    box(0,-2.27,.42,1.70,.12,.16,st,.03);box(0,-2.25,.62,.92,.04,.22,dk,.01);[box(0,-2.275,.65+i*.055,.86,.012,.018,st,.002) for i in range(4)]
    for q in(-1,1):cyl(q*.62,-2.25,.74,.115,.05,mat('#fff0c8','emit',emit=head) if head else mat('#d8d8c8','glass'),rot=(90,0,0),seg=28);ring(q*.62,-2.28,.74,.118,.014,st);box(q*.70,-2.25,.54,.14,.03,.05,mat('#e88a2a','gloss',rough=.2),.006);box(q*.92,-1.02,1.10,.12,.06,.13,dk,.02)
    for yy in(-1.62,1.08):
        for q in(-1,1):cyl(q*.76,yy,.33,.33,.20,rb,rot=(0,90,0),seg=36,bev=.03);cyl(q*.865,yy,.33,.18,.02,st,rot=(0,90,0),seg=24)
    box(0,.88,.52,1.60,2.0,.06,p,.01);[box(q*.79,.88,.58,.05,2.0,.42,p,.012) for q in(-1,1)];box(0,-.12,.58,1.60,.05,.42,p,.012);box(0,1.87,.58,1.60,.05,.42,p,.012)
    if load:load()
    if head:[lamp(q*.62,-2.5,.74,head*7,'#ffe6b0',.08,'SPOT',look=(q*.8,-7,.1),spot=60) for q in(-1,1)]
    return endgrp(k,(x,y,0),rz,s)
def amph(x,y,ph=0,lit=1.0,s=1.0,day=False):
    # ที่ว่าการไม้สองชั้น หลังคาปั้นหยา มุขหน้า บันไดปูน (ออกแบบเอง ไม่ใช่อำเภอจริง) หน้าอาคารอยู่ที่ y=0
    k=grp();cr=mat('#c8b890','wood',rough=.6,var=.22,scale=3);gn=mat('#3f6a58','wood',rough=.5,var=.25);cc=mat('#a8a294','concrete',var=.3);rf=mat('#7a3c2c','tile',rough=.5,var=.35,scale=4);wn=mat('#ffcf88','emit',emit=.55*lit) if lit else mat('#1a2428','gloss')
    box(0,2.6,0,13,5.2,.6,cc,.03);box(0,2.6,.6,12.4,4.8,5.6,cr,.02);[box(0,.17,.6+i*.20,12.42,.012,.012,mat('#a8986e','wood',var=.2),0) for i in range(28)];box(0,.12,3.25,12.7,.24,.18,gn,.02);[box(-6.2+i*2.48,.10,.6,.18,.18,5.6,gn,.02) for i in range(6)]
    for j in range(2):
        for i in range(5):
            X=-4.96+i*2.48
            if j==0 and i==2:continue
            box(X,.14,1.35+j*2.7,1.30,.05,1.35,wn if (i*3+j*2)%4 else mat('#2a3436','gloss',rough=.2),0);[box(X+q*.33,.09,1.35+j*2.7,.05,.05,1.35,gn,.005) for q in(-2,-1,0,1,2)];[box(X,.09,1.35+j*2.7+q,1.42,.06,.06,gn,.005) for q in(0,.66,1.32)];[box(X+q*.98,.04,1.33+j*2.7,.60,.05,1.40,gn,.008,rot=(0,0,-q*24)) for q in(-1,1)]
    z=6.2;mesh([(-6.9,-.8,z),(6.9,-.8,z),(6.9,5.9,z),(-6.9,5.9,z),(-4.4,2.6,z+2.1),(4.4,2.6,z+2.1)],[(0,1,5,4),(1,2,5),(2,3,4,5),(3,0,4)],rf);box(0,-.80,z-.14,13.8,.10,.16,gn,.01);[tube([(-6.9+i*.55,-.84,z+.03),(-6.9+i*.55+(2.5 if i<5 else 0)*0,-.80,z+.03)],.05,rf) for i in range(26)]
    # มุขหน้า
    box(0,-1.2,.0,3.4,2.4,.6,cc,.03);[box(q*1.45,-2.15,.6,.20,.20,2.75,gn,.02) for q in(-1,1)];mesh([(-2.05,-2.75,3.3),(2.05,-2.75,3.3),(0,-2.75,4.35),(-2.05,.1,3.3),(2.05,.1,3.3),(0,.1,4.35)],[(0,2,5,3),(1,4,5,2)],rf);mesh([(-1.95,-2.55,3.3),(1.95,-2.55,3.3),(0,-2.55,4.25)],[(0,1,2)],cr);box(0,-2.60,3.22,4.0,.10,.14,gn,.01);box(0,.08,.6,1.9,.05,2.35,mat('#ffd08a','emit',emit=.75*lit) if lit else gn,0);[box(q*.75,.0,.6,.42,.05,2.35,gn,.01) for q in(-1.75,1.75)]
    [box(0,-2.55-i*.30,0,2.8,.34,.50-i*.12,cc,.015) for i in range(4)];return endgrp(k,(x,y,0),0,s)
def stall(x,y,rz=0,c='#c8583a',c2='#efe4c8',w=1.9,ph=0,s=1.0,seed=0,goods=1,lit=1):
    k=grp();wd=mat('#6a4a32','wood',rough=.55,var=.35);r=random.Random(seed);[tube([(p*w/2,q*.55,0),(p*w/2,q*.55,2.0+.25*(q>0))],.024,wd) for p in(-1,1) for q in(-1,1)];n=10
    for i in range(n):
        X=-w/2-.1+(i+.5)*(w+.2)/n;ww=(w+.2)/n;m=mat(c if i%2 else c2,'fabric',var=.15);vs=[]
        for j in range(6):yy=-.95+j*.34;zz=1.92+.07*j-.05*math.sin(j*math.pi/5)+.012*math.sin(math.tau*ph+i*.5+j);vs+=[(X-ww/2,yy,zz),(X+ww/2,yy,zz)]
        vs=[(X-ww/2,-.97,1.76+.012*math.sin(math.tau*ph+i)),(X+ww/2,-.97,1.76+.012*math.sin(math.tau*ph+i+.5))]+vs;mesh(vs,[(a*2,a*2+1,a*2+3,a*2+2) for a in range(6)],m)
    box(0,0,.70,w,.95,.05,wd,.01);box(0,-.46,.25,w,.03,.46,wd,.01);[box(q*(w/2-.08),0,0,.06,.85,.70,wd,.01) for q in(-1,1)]
    if goods==1:
        for i in range(5):
            X=-w/2+.22+i*(w-.4)/4;c3=('#4a7a34','#c84a2a','#e0a83a','#6a4a7a','#8aa84a')[(i+seed)%5];cyl(X,-.12,.75,.15,.07,mat('#a8804a','fabric',var=.3,scale=14),seg=24,r2=.18);[ball(X+r.uniform(-.10,.10),-.12+r.uniform(-.10,.10),.85+r.uniform(0,.05),.045,mat(c3,'gloss',rough=.4,var=.25)) for _ in range(12)]
    if goods==2:
        for i in range(6):lant(-w/2+.25+i*(w-.5)/5,-.62,1.55,.55,LC[(i+seed)%5],1.5*lit,.015*math.sin(math.tau*ph+i),0,1.80,i%2)
    if lit:ball(0,-.2,1.78,.05,mat('#ffe0a0','emit',emit=16));lamp(0,-.25,1.62,24*lit,'#ffc070',.08)
    return endgrp(k,(x,y,0),rz,s)
def smoke(x,y,z,n,ph,h=3.0,w=.5,drift=.8,c='#c8ccd8',a=.4,seed=0,e=.7):
    for i in range(n):q=(ph+i/n)%1;mist_card(x+drift*q*q+.12*math.sin(q*7+i),y+.01*i,z+h*q,w*(1+2.6*q),w*(1.5+1.2*q),c,a*min(1,q*7)*(1-q)**.8,e,seed+i,1.6,True)
def moonvalley(ph,seed=3,y=30,mist=4,cols=('#20304e','#16223a','#0e1828')):
    stars(130,60,10,38,46,seed);hills(((48,13,cols[0],.8),(38,9,cols[1],.65),(30,5.5,cols[2],.5)),seed);a2=math.tau*ph;[mist_card(-15+i*10+.5*math.sin(a2+i),27-i*.8,2.2,17,3.0,'#7f9cc0',.42+.05*math.sin(a2+i),.7,seed=i+seed,scale=.2) for i in range(mist)]
