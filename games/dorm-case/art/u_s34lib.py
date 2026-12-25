# ชิ้นส่วนซีซั่น 7 โรงพยาบาลร้างที่เป็นกองถ่ายหนังผี: ห้องกระเบื้องเก่า เตียงเข็นกับคนนอนเป็นศพ ไฟถ่ายหนัง กล้อง รางดอลลี่ ลังอุปกรณ์ เก้าอี้ผ้าใบ รถเข็นคนไข้ เสาน้ำเกลือ สายไฟ
from u_s30lib import *
from u_s26lib import motes,sheet_,cables
MINT=('#7fa396','#749889','#8aaea0');PLA='#b9b49e'
def hspot(x,y,z,tx,ty,tz,p,c='#fff0d8',sp=48,sz=.12):return lamp(x,y,z,p,c,sz,'SPOT',look=(tx,ty,tz),spot=sp)
def peel(y,x0,x1,z0,z1,n,seed=0,c='#8a8472',holes=()):
    r=random.Random(seed);m=mat(c,'concrete',var=.35,scale=5)
    for i in range(n):
        cx,cz=r.uniform(x0,x1),r.uniform(z0,z1);R=r.uniform(.08,.34);k=11
        if any(a-R-.1<cx<b+R+.1 and c1-R<cz<d+R for a,c1,b,d in holes):continue
        mesh([(cx+math.cos(a*math.tau/k)*R*r.uniform(.5,1.1),y-.004-.001*i,cz+math.sin(a*math.tau/k)*R*r.uniform(.5,1.2)*.8) for a in range(k)],[tuple(range(k))],m)
# ผนังหลัง + ข้าง กระเบื้องมินต์ครึ่งล่าง ปูนลอกครึ่งบน พื้นตารางหมากรุก
def hroom(x0,x1,y1,h,y0=-4,holes=(),side=(1,1),seed=1,mint=MINT,pl=PLA,floor=('#8f8c80','#4e5a58','#86837a'),wains=1.35,ceil=1,rough=.22,pe=1):
    r=random.Random(seed);tiles(x0,x1,y0,y1,.46,floor,'#2e302e',rough=rough,seed=seed);pm=mat(pl,'wall',var=.32,scale=1.4);wall(y1+.1,x0-.25,x1+.25,0,h,pm,holes);ts=.23;gm=[mat(c,'tile',var=.18,scale=2) for c in mint]
    def hole(x,z):return any(a-.02<x<c+.02 and b-.02<z<d+.02 for a,b,c,d in holes)
    nx=int((x1-x0)/ts);nz=int(wains/ts)
    for i in range(nx):
        for j in range(nz):
            x,z=x0+(i+.5)*ts,(j+.5)*ts
            if hole(x,z) or r.random()<.025:continue
            box(x,y1-.012,z-ts/2,ts-.010,.018,ts-.010,gm[r.randrange(3)],0)
    box((x0+x1)/2,y1-.02,nz*ts,x1-x0,.05,.05,mat('#40564e','gloss',rough=.4),.006)
    for q,xx,on in((-1,x0,side[0]),(1,x1,side[1])):
        if not on:continue
        box(xx+q*.1,(y0+y1)/2+.1,0,.2,y1-y0+.2,h,pm,0);box(xx-q*.006,(y0+y1)/2,0,.02,y1-y0,nz*ts,gm[0],0);[box(xx-q*.018,(y0+y1)/2,k*ts,.006,y1-y0,.008,mat('#5c766c','tile',var=.1),0) for k in range(1,nz)];[box(xx-q*.018,y1-(k+.5)*ts*2,0,.006,.008,nz*ts,mat('#5c766c','tile',var=.1),0) for k in range(int((y1-y0)/ts/2))];box(xx-q*.02,(y0+y1)/2,nz*ts,.05,y1-y0,.05,mat('#40564e','gloss',rough=.4),0)
    if pe:peel(y1,x0+.3,x1-.3,nz*ts+.2,h-.15,int((x1-x0)*2.2),seed,holes=holes)
    if ceil:box((x0+x1)/2,(y0+y1)/2,h,x1-x0+.4,y1-y0+.4,.1,mat('#8c897a','concrete',var=.35),0)
# คนนอนเป็นศพ เท้าอยู่ -y หัวอยู่ +y ผ้าคลุมถึงอก แป้งขาว ป้ายเท้า
def lyer(z,seed=0,ph=0,face=1,tag=1,cover=.52,breath=1,toe=1,cl='#e6e8e4'):
    r=random.Random(seed*13+5);sk=mat('#d8d4c6','wall',var=.05);ft=mat(('#c89470','#b88058','#dca884')[seed%3],'wall',var=.08);h=mat(r.choice(('#17110f','#241811','#8a857c','#c0bab0')),'fabric',rough=.5,var=.25,scale=14);b=.010*math.sin(math.tau*ph+seed*1.7)*breath
    nx,ny=26,44;L0,L1=-.80,cover;vs=[];
    for j in range(ny+1):
        v=j/ny;y=L0+(L1-L0)*v
        leg=1-min(1,max(0,(v-.45)/.15))
        for i in range(nx+1):
            u=-1+2*i/nx;x=u*.36;body=.17*(1-min(1,abs(u)/.72)**2.4)+.02
            two=.115*(math.exp(-((u-.30)/.20)**2)+math.exp(-((u+.30)/.20)**2))+.02
            zz=(two*leg+(body+b*(v>.6))*(1-leg))*(1 if v>.04 else .75)
            e=max(0,abs(u)-.80)/.20;zz=zz*(1-e)-.16*e+.007*fbm(x*7+seed,y*7,1,seed)+.010*math.sin(y*26+seed+u*3)*(1-abs(u))*.4
            vs.append((x*(1+.10*e),y,z+max(zz,-.18)))
    mesh(vs,[(j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i+1,(j+1)*(nx+1)+i) for j in range(ny) for i in range(nx)],mat(cl,'fabric',rough=.9,var=.08,scale=6),True)
    for q in(-1,1):
        k=grp();ball(0,0,.045,.050,ft,(.85,1.0,1.5));ball(0,-.015,.125,.043,ft,(1,.62,1.1));[ball(-.028+i*.016,-.026,.170-.006*abs(i-1.0),.0115,ft,(1,.8,1.25)) for i in range(5)];e=endgrp(k,(q*.105,-.85,z+.015),q*(16 if toe>0 else -14));e.rotation_euler[1]=math.radians(q*(20 if toe>0 else -16))
    if tag:
        s=.02*math.sin(math.tau*ph+seed);tube([(.105,-.875,z+.17),(.12+s*.4,-.905,z+.10),(.125+s,-.915,z+.06)],.0025,mat('#5a4a3a','fabric'));box(.125+s,-.918,z-.08,.10,.004,.15,mat('#e8dcb4','fabric',var=.1),.002);[box(.125+s,-.921,z-.02+i*.022,.05,.002,.005,mat('#4a4a50','wall',var=0),0) for i in range(3)]
    # อก คอ หน้า ผม
    loft([(cover-.05,0,z+.085,.185,.085,0,5,1),(cover+.04,0,z+.085,.18,.08,0,5,1),(cover+.10,0,z+.09,.09,.06,0,5,1)],mat('#e2e0d6','fabric',var=.1),24) if False else ball(0,cover+.01,z+.075,.17,mat('#dcdad0','fabric',var=.1),(1.05,.62,.52))
    cyl(0,cover+.13,z+.10,.045,.12,sk,rot=(90,0,0),seg=16);ball(0,cover+.265,z+.125,.098,sk,(.92,1.16,1));ball(0,cover+.30,z+.112,.107,h,(1.02,1.10,.94))
    if face:
        dk=mat('#4a3a3c','wall',var=0);y=cover+.275;zf=z+.222
        for q in(-1,1):tube([(q*.054,y,zf-.012),(q*.036,y-.004,zf-.001),(q*.018,y,zf-.004)],.0035,dk);ball(q*.036,y,zf-.022,.024,mat('#8a7a86','wall',var=.05),(1.1,.8,.8));tube([(q*.056,y+.026,zf-.016),(q*.036,y+.032,zf-.006),(q*.018,y+.028,zf-.008)],.0045,h)
        ball(0,y-.03,zf-.002,.015,sk,(1,1.3,1));tube([(-.024,y-.068,zf-.014),(0,y-.070,zf-.008),(.024,y-.068,zf-.014)],.0045,mat('#7a4a52','wall',var=0))
def gurney(x,y,rz=0,seed=0,ph=0,who=1,wheel='#15171a',z=.80,pil=1,**k):
    g=grp();st=mat('#a8b2b4','metal',rough=.32,var=.35);wm=mat(wheel,'gloss',rough=.4)
    [tube([(q*.36,-1.02,z),(q*.36,1.02,z)],.018,st) for q in(-1,1)];[tube([(-.36,w*1.02,z),(.36,w*1.02,z)],.018,st) for w in(-1,1)];box(0,0,z-.02,.70,2.0,.03,mat('#8a9496','metal',rough=.45,var=.4),.004)
    tube([(-.32,.98,z),(-.32,1.10,z+.16),(.32,1.10,z+.16),(.32,.98,z)],.015,st)
    for a in(-1,1):
        tube([(a*.32,-.85,z-.02),(a*.32,.35,.18)],.015,st);tube([(a*.32,.85,z-.02),(a*.32,-.35,.18)],.015,st);tube([(a*.32,-.85,.17),(a*.32,.85,.17)],.016,st)
        for b in(-1,1):cyl(a*.32,b*.82,.07,.070,.035,wm,rot=(0,90,0),seg=22);cyl(a*.32,b*.82,.07,.028,.040,st,rot=(0,90,0),seg=14)
    box(0,0,z+.012,.66,1.94,.07,mat('#d8d6ca','fabric',var=.12),.025)
    if pil:box(0,.80,z+.08,.42,.28,.075,mat('#efece0','fabric',var=.06),.035)
    if who:lyer(z+.085,seed,ph,**k)
    return endgrp(g,(x,y,0),rz)
# ไฟถ่ายหนังหัวกลมมีบานพับ บนขาตั้งสามขา หันไปมุม rz ก้ม pt
def fresnel(x,y,h,rz=0,pt=18,on=1,s=1.0,c='#fff2d8',e=9,col='#26292c',legs=1):
    dk=mat(col,'metal',rough=.5,var=.25);st=mat('#9aa0a2','metal',rough=.3);g=grp()
    if legs:
        tube([(0,0,.30),(0,0,h)],.018,st);tube([(0,0,.55),(0,0,h*.72)],.026,dk)
        for i in range(3):a=i*math.tau/3+.4;tube([(0,0,.62),(math.cos(a)*.46,math.sin(a)*.46,.02)],.013,st)
    tube([(-.21,0,h+.17),(-.21,0,h),(.21,0,h),(.21,0,h+.17)],.013,dk);k=grp();cyl(0,.02,0,.17,.30,dk,rot=(90,0,0),seg=28);cyl(0,-.135,0,.150,.02,mat(c,'emit',emit=e) if on else mat('#aab4b8','gloss',rough=.08),rot=(90,0,0),seg=28);ring(0,-.135,0,.160,.012,dk)
    [box(0,.19,-.10+i*.05,.24,.03,.014,dk,0) for i in range(5)]
    for q in(-1,1):box(q*.235,-.24,-.15,.012,.20,.30,dk,.003,rot=(0,0,q*34));box(0,-.24,q*.235-.006,.30,.20,.012,dk,.003,rot=(-q*34,0,0))
    e_=endgrp(k,(0,0,h+.17));e_.rotation_euler[0]=math.radians(pt);return endgrp(g,(x,y,0),rz,s)
def moviecam(x,y,z=0,rz=0,h=1.35,s=1.0,rec=1,mon=1,tilt=4,head=0):
    dk=mat('#17191c','gloss',rough=.45,var=.2);gr=mat('#3a3e42','metal',rough=.4,var=.2);st=mat('#8a9092','metal',rough=.3);g=grp()
    for i in range(3):a=i*math.tau/3+math.pi/2;tube([(0,0,h-.12),(math.cos(a)*.26,math.sin(a)*.26,h*.45),(math.cos(a)*.50,math.sin(a)*.50,.02)],.022,dk);tube([(math.cos(a)*.26,math.sin(a)*.26,h*.45),(math.cos(a)*.50,math.sin(a)*.50,.02)],.015,st)
    cyl(0,0,h-.14,.075,.10,gr,seg=24);k=grp();box(0,.02,0,.17,.42,.20,dk,.02);box(0,.27,.02,.12,.12,.15,gr,.012);[cyl(-.0,.02+q*.12,.31,.115,.075,dk,rot=(0,90,0),seg=30) for q in(-1,1)];[cyl(.040,.02+q*.12,.31,.045,.01,st,rot=(0,90,0),seg=18) for q in(-1,1)]
    cyl(0,-.27,.10,.062,.16,gr,rot=(90,0,0),seg=26);cyl(0,-.35,.10,.055,.012,mat('#2a4a6a','gloss',rough=.05),rot=(90,0,0),seg=26);box(0,-.40,.01,.25,.10,.18,dk,.008);box(0,-.45,.19,.27,.16,.008,dk,.002,rot=(-18,0,0))
    if mon:box(-.20,.10,.15,.19,.025,.13,dk,.006,rot=(0,0,8));box(-.20,.117,.163,.165,.004,.10,mat('#bcd4dc','emit',emit=1.1),0,rot=(0,0,8))
    if rec:ball(.05,-.19,.215,.011,mat('#ff3a2a','emit',emit=12*rec))
    tube([(.09,.18,.02),(.20,.46,-.14)],.011,st);e=endgrp(k,(0,0,h));e.rotation_euler[0]=math.radians(tilt);e.rotation_euler[2]=math.radians(head);return endgrp(g,(x,y,z),rz,s)
def fcase(x,y,z=0,rz=0,w=.7,d=.45,h=.42,c='#2a2d31'):
    k=grp();al=mat('#aab0b4','metal',rough=.3,var=.2);box(0,0,0,w,d,h,mat(c,'wall',var=.25),.012);[tube([(a*w/2,b*d/2,.01),(a*w/2,b*d/2,h-.01)],.013,al) for a in(-1,1) for b in(-1,1)];[tube([(-w/2,b*d/2,zz),(w/2,b*d/2,zz)],.012,al) for b in(-1,1) for zz in(.01,h*.72,h-.01)];[ball(a*w/2,b*d/2,h-.01,.024,al) for a in(-1,1) for b in(-1,1)];[box(a*w*.25,-d/2-.012,h*.66,.07,.014,.075,al,.004) for a in(-1,1)];tube([(-.07,-d/2-.02,h*.42),(-.07,-d/2-.045,h*.40),(.07,-d/2-.045,h*.40),(.07,-d/2-.02,h*.42)],.009,al);return endgrp(k,(x,y,z),rz)
def coil(x,y,z=0,R=.20,c='#1a1c1e',n=5,seed=0):
    r=random.Random(seed);m=mat(c,'gloss',rough=.55,var=.1);[ring(x+r.uniform(-.012,.012),y+r.uniform(-.012,.012),z+.014+i*.022,R+r.uniform(-.02,.02),.012,m,rot=(r.uniform(-3,3),r.uniform(-3,3),0)) for i in range(n)]
def wires(n,x0,x1,y0,y1,seed=0,c=('#17181a','#2a2016','#1a2a3a'),z=.012):
    r=random.Random(seed)
    for i in range(n):
        a,b=r.uniform(x0,x1),r.uniform(x0,x1);p=r.uniform(0,6);tube([(a+(b-a)*t/18+.16*math.sin(t*.55+p),y0+(y1-y0)*t/18,z) for t in range(19)],.0105,mat(c[i%3],'gloss',rough=.6))
def dirchair(x,y,rz=0,c='#6a2028',s=1.0):
    k=grp();wd=mat('#7a5232','wood',rough=.4,var=.25);fb=mat(c,'fabric',var=.15)
    for q in(-1,1):tube([(q*.26,-.22,0),(q*.26,.22,.62)],.017,wd);tube([(q*.26,.22,0),(q*.26,-.22,.62)],.017,wd);box(q*.27,0,.62,.06,.48,.03,wd,.006);tube([(q*.26,.19,.62),(q*.26,.25,1.02)],.016,wd)
    box(0,0,.44,.50,.40,.016,fb,.004);box(0,.245,.78,.54,.016,.22,fb,.006,rot=(-8,0,0));return endgrp(k,(x,y,0),rz,s)
def wchair(x,y,rz=0,s=1.0,roll=0,c='#3a4a4e'):
    k=grp();st=mat('#a8aeb0','metal',rough=.28,var=.3);fb=mat(c,'fabric',var=.25);bl=mat('#17191b','gloss',rough=.5)
    for q in(-1,1):
        ring(q*.31,.08,.30,.29,.014,bl,rot=(90,0,90));ring(q*.335,.08,.30,.25,.007,st,rot=(90,0,90));[tube([(q*.31,.08,.30),(q*.31,.08+.28*math.cos(a),.30+.28*math.sin(a))],.0035,st) for a in[roll+i*math.tau/12 for i in range(12)]];cyl(q*.31,.08,.30,.03,.05,st,rot=(0,90,0),seg=14);cyl(q*.27,-.34,.075,.075,.03,bl,rot=(0,90,0),seg=20)
        tube([(q*.27,-.34,.14),(q*.27,-.30,.50),(q*.27,.24,.50),(q*.27,.30,.98),(q*.27,.42,1.0)],.014,st);tube([(q*.27,-.28,.70),(q*.27,.24,.70)],.013,st);box(q*.27,-.04,.70,.06,.34,.035,bl,.012);tube([(q*.18,-.34,.46),(q*.18,-.52,.12)],.012,st);box(q*.14,-.56,.09,.14,.17,.018,bl,.006)
    box(0,-.03,.49,.50,.46,.04,fb,.015);box(0,.27,.54,.50,.03,.42,fb,.012,rot=(-7,0,0));return endgrp(k,(x,y,0),rz,s)
def ivpole(x,y,ph=0,bag='#d8c48a',s=1.0):
    st=mat('#b8c0c2','metal',rough=.25,var=.2);k=grp();tube([(0,0,.08),(0,0,1.86)],.011,st);[tube([(0,0,.09),(math.cos(a)*.26,math.sin(a)*.26,.04)],.012,st) for a in[i*math.tau/5 for i in range(5)]];tube([(-.12,0,1.82),(-.10,0,1.88),(.10,0,1.88),(.12,0,1.82)],.007,st);w=.02*math.sin(math.tau*ph);box(-.11+w,0,1.56,.11,.035,.22,mat(bag,'glass' if False else 'gloss',rough=.15,var=.1),.02);tube([(-.11+w,0,1.56),(-.08,.02,1.2),(-.14,.05,.8)],.004,mat('#d8d8d0','gloss'));return endgrp(k,(x,y,0),0,s)
def slate(x,y,z,rz=0,s=1.0,rx=0,op=18):
    k=grp();bk=mat('#1c1f22','wall',var=.15);wh=mat('#e8e6dc','wall',var=.05);box(0,0,0,.30,.012,.21,bk,.004);[box(0,-.008,.045+i*.045,.27,.002,.004,wh,0) for i in range(4)];[box(-.10+i*.09,-.008,.055+(i%2)*.09,.05,.002,.012,wh,0) for i in range(3)];g=grp()
    [box(-.127+i*.05,0,0,.026,.014,.036,(wh,bk)[i%2],0,rot=(0,24,0)) for i in range(6)];box(0,.003,0,.30,.010,.036,bk,.002);e=endgrp(g,(0,0,.215));e.rotation_euler[1]=math.radians(-op);r=endgrp(k,(x,y,z),rz,s);r.rotation_euler[0]=math.radians(rx);return r
def cot(x,y,rz=0,c='#5a6a4a',who=0,seed=0,ph=0):
    k=grp();st=mat('#8a8e90','metal',rough=.4);[tube([(q*.34,-.92,.36),(q*.34,.92,.36)],.016,st) for q in(-1,1)];[tube([(-.34,w,.36),(.34,w,.02)],.013,st) or tube([(.34,w,.36),(-.34,w,.02)],.013,st) for w in(-.7,.7)];box(0,0,.35,.68,1.84,.03,mat(c,'fabric',var=.2),.01);box(0,.72,.38,.42,.28,.08,mat('#d8d0bc','fabric',var=.1),.035)
    if who:lyer(.40,seed,ph,0,0,.46,cl=('#8a5a4a','#4a6a8a','#6a7a4a','#a8885a')[seed%4])
    return endgrp(k,(x,y,0),rz)
def rack(x,y,w=1.6,n=14,rz=0,ph=0,seed=0,cols=('#d8d4c4','#e8e4d8','#a8b4a8','#7a3a3a','#c8c0a8','#5a6a7a')):
    k=grp();st=mat('#9aa0a2','metal',rough=.3);r=random.Random(seed);[tube([(q*w/2,-.2,.03),(q*w/2,.2,.03)],.014,st) or tube([(q*w/2,0,.03),(q*w/2,0,1.66)],.014,st) for q in(-1,1)];tube([(-w/2,0,1.66),(w/2,0,1.66)],.014,st)
    for i in range(n):
        xx=-w/2+.08+(w-.16)*i/(n-1);c=mat(cols[r.randrange(len(cols))],'fabric',var=.18,scale=5);l=r.uniform(.72,1.15);sw=.012*math.sin(math.tau*ph+i);loft([(1.62-l,xx+sw,0,.035,.24,.06,7,i),(1.62-l*.5,xx+sw*.5,0,.030,.20,.05,7,i),(1.55,xx,0,.024,.19,.02,5,i),(1.60,xx,0,.012,.05,0,5,i)],c,20);tube([(xx,0,1.66),(xx,0,1.60)],.004,st)
    return endgrp(k,(x,y,0),rz)
def xshade(x,y,z,ph,k=0,on=1,s=1.0,c='#e8f6e8',p=22,fl=0):
    # หลอดนีออนคู่ในราง กะพริบ fl
    v=on*(1-fl*(.55+.45*math.sin(math.tau*(ph*3+k)))*(math.sin(math.tau*(ph+k))>0));dk=mat('#c8ccc4','metal',rough=.5,var=.25);box(x,y,z,.16*s,1.2*s,.05,dk,.008);[cyl(x+q*.045*s,y,z-.018,.016*s,1.12*s,mat(c,'emit',emit=round(.3+5*v,2)) if v>.02 else mat('#8a9290','gloss',rough=.3),rot=(90,0,0),seg=12) for q in(-1,1)]
    if v>.02:lamp(x,y,z-.12,p*v,c,(.2,1.0),'AREA',look=(x,y,0))
