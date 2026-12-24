# ตัวช่วยของแฟ้มลับที่ 2 (คนดูคนที่ 14): รถตู้ทึบหกล้อ พื้นเปียก คนจากด้านหลัง หมา กระสอบ
from u_s16lib import *
import blib
def truck(col='#dfe3e2',cab=None,open_=0.0,tail=1.2,stripe='#c8443a',lock=True,inside=None,L=4.8):
    # ท้ายรถอยู่ที่ y=0 หันเข้ากล้อง ตัวรถยาวไปทาง +y กลางรถ x=0
    w=mat(col,'gloss',rough=.34,var=.14,scale=1.8);wd=mat(col,'gloss',rough=.42,var=.28,scale=2.6);dk=mat('#15171b','gloss',rough=.4,var=.1);st=mat('#9aa4a8','metal',rough=.32,var=.25);rb=mat('#121316','fabric',var=.15);fr=mat('#3a4046','metal',rough=.5,var=.35)
    hw=1.12;z0=1.02;H_=2.35
    # ตู้: ผนังข้าง หลังคา พื้น เป็นลอนตั้ง
    for s in(-1,1):
        box(s*(hw-.03),L/2,z0,.06,L,H_,w,.01)
        for i in range(int(L/.22)):box(s*(hw+.012),.12+i*.22,z0+.10,.035,.09,H_-.22,wd,.012)
    box(0,L/2,z0+H_-.05,2*hw,L,.06,w,.02);box(0,L/2,z0-.06,2*hw,L,.10,fr,.01);box(0,L-.03,z0,2*hw,.06,H_,w,0)
    # กรอบท้าย ประตูสองบาน ลอน แกนล็อก
    for s in(-1,1):box(s*(hw-.04),0,z0-.04,.10,.10,H_+.06,st,.012)
    box(0,0,z0+H_-.08,2*hw,.10,.12,st,.012);box(0,0,z0-.10,2*hw,.12,.12,st,.012)
    for s in(-1,1):
        k=grp();dw=hw-.09
        box(-s*dw/2,0,z0+.03,dw-.015,.05,H_-.13,w,.01)
        for i in range(4):box(-s*(.13+i*.255),-.035,z0+.14,.13,.03,H_-.36,wd,.014)
        for q in(.26,.72):
            x=-s*(dw*q+.02);cyl(x,-.075,z0+.02,.017,H_-.12,st,seg=14)
            for zz in(.12,1.1,2.0):box(x,-.055,z0+zz,.09,.05,.06,st,.008)
            tube([(x,-.09,z0+.78),(x+s*.02,-.12,z0+.78),(x+s*.24,-.11,z0+.74)],.015,st)
        for zz in(.2,.85,1.5,2.05):cyl(0,-.03,z0+zz,.022,.13,st,seg=12)
        if stripe:
            for i in range(3):box(-s*(.12+i*.32),-.054,z0+.045,.16,.006,.05,mat('#d8362c' if i%2==0 else '#f0ece0','gloss',rough=.2,var=.05),0)
        endgrp(k,(s*(hw-.09),-.02,0),-s*open_*118)
    if lock and open_<.05:
        ring(.03,-.135,z0+.80,.035,.009,st,rot=(90,0,0));box(.03,-.135,z0+.68,.085,.035,.09,mat('#d08a98','metal',rough=.25,var=.15),.012)
    # กันชน ไฟท้าย ป้ายเปล่า บังโคลน ล้อคู่
    box(0,.02,.52,2.1,.12,.16,fr,.02)
    for i in range(12):box(-.96+i*.175,-.045,.555,.10,.008,.09,mat('#e0b030' if i%2 else '#17181b','gloss',var=.2),0,rot=(0,24,0))
    for s in(-1,1):
        box(s*.82,-.03,.76,.34,.07,.15,dk,.012);box(s*.90,-.07,.785,.14,.02,.10,mat('#e8261c','emit',emit=tail*3.2),.01);box(s*.755,-.07,.785,.10,.02,.10,mat('#ff8a20' if tail>2 else '#b86a20','gloss' if tail<=2 else 'emit',emit=0 if tail<=2 else tail),.01)
        box(s*.82,.55,.12,.40,.02,.52,rb,.01)
        for y in(1.05,L+.95):
            for q in((.70,.98) if y<2 else (.86,)):cyl(s*q,y,.42,.42,.22,rb,rot=(0,90,0),seg=36,bev=.03)
            cyl(s*1.10,y,.42,.22,.03,st,rot=(0,90,0),seg=24,bev=.008)
    box(0,-.05,.72,.42,.02,.14,mat('#e8e4d4','wall',var=.06),.004)
    for s in(-1,1):box(s*.45,L/2,.70,.10,L+1.6,.16,fr,.01)
    # หัวรถ
    c=mat(cab or col,'gloss',rough=.25,var=.1);gl=mat('#142436','gloss',rough=.05,var=0)
    box(0,L+.95,.62,2.05,1.5,1.75,c,.10);box(0,L+.98,1.45,2.07,.75,.62,gl,.04);[box(s*1.24,L+1.35,1.5,.14,.08,.34,dk,.02) for s in(-1,1)]
    if tail>.2:[lamp(s*.90,-.22,.82,2.2*tail,'#ff3020',.08) for s in(-1,1)]
def wet(x0=-9,x1=9,y0=-9,y1=14,ph=0,pud=(),day=False,asp='#33383f',seed=1,rough=.20):
    a=mat(asp,'concrete',rough=rough,var=.42,scale=1.8);box((x0+x1)/2,(y0+y1)/2,-.12,x1-x0,y1-y0,.12,a,0);r=random.Random(seed);wt=water_mat('#0a1220',.02,.06,3,ph)
    for k,(x,y,rx,ry_) in enumerate(pud):
        c=[(math.cos(i*math.tau/40),math.sin(i*math.tau/40)) for i in range(40)]
        mesh([(x,y,.004)]+[(x+p*rx*(1+.35*fbm(p,q,1.4,k)),y+q*ry_*(1+.35*fbm(p,q,1.4,k+7)),.004) for p,q in c],[(0,i+1,(i+1)%40+1) for i in range(40)],wt)
        for j in range(6):
            q=(ph+j*.37+k*.21)%1;ring(x+r.uniform(-.6,.6)*rx,y+r.uniform(-.5,.5)*ry_,.007,.02+.12*q,.0045*(1-q)+.0008,mat('#a8c0e0','emit',emit=.32*(1-q)+.01),rot=(0,0,0))
def drizzle(n,ph,xr,yr,top,seed=2,e=.32,slant=.05,w=.0022):
    r=random.Random(seed);m=mat('#b4c8ea','emit',emit=e)
    for i in range(n):
        x=r.uniform(*xr);y=r.uniform(*yr);q=(r.random()+ph*r.choice((1,2)))%1;z=top*(1-q);l=r.uniform(.2,.45);tube([(x+z*slant,y,z),(x+(z+l)*slant,y,z+l)],w*(.55 if y<-2 else 1),m)
def sack(x,y,z,rz=0,c='#c8a86a',seed=0,w=.62,d=.40,h=.17,band='#8a3b32'):
    # กระสอบวางนอน ปูดตรงกลาง มุมแหลม
    m=mat(c,'fabric',var=.18,scale=9);n=14;vs=[];fs=[]
    for t in(0,1):
        for j in range(n+1):
            for i in range(n+1):
                u=i/n*2-1;v=j/n*2-1;b=(1-abs(u)**3.2)*(1-abs(v)**3.2);zz=(h*b if t else 0)+.03*(1-b)+(.02*fbm(u*2,v*2,1.5,seed) if t else 0);vs.append((u*w/2*(1-.05*v*v),v*d/2*(1-.06*u*u),zz))
    N=(n+1)*(n+1)
    for j in range(n):
        for i in range(n):a=j*(n+1)+i;fs.append((N+a,N+a+1,N+a+n+2,N+a+n+1));fs.append((a,a+n+1,a+n+2,a+1))
    k=grp();mesh(vs,fs,m,True);box(0,0,h*.985,w*.42,d*.55,.008,mat('#efe6cc','fabric',var=.08),.003);ball(-.05,0,h+.006,.045,mat(band,'fabric',var=.1),(1,1,.12));[ball(-.05+a,.055,h+.006,.018,mat(band,'fabric',var=.1),(1,1,.2)) for a in(-.05,-.018,.018,.05)]
    return endgrp(k,(x,y,z),rz)
def dog(x,y,z,rz=0,c='#a87a4a',s=1.0,sit=True,wag=0,ear=1,face_=None):
    # หมานั่ง: ลำตัว อก หัว ปาก หู หาง ขาหน้า
    k=grp();m=mat(c,'fabric',var=.22,scale=8);l=mat(face_ or '#e8d4b0','fabric',var=.12);d=mat('#17120e','gloss',rough=.2)
    loft([(0,0,.10,.13,.17,.02,5,0),(.12,0,.10,.145,.18,.02,5,0),(.28,0,.02,.115,.125,.02,5,0),(.42,0,-.05,.085,.09,.02,5,0),(.50,0,-.07,.07,.075,0,5,0)],m,30)
    ball(0,-.10,.57,.095,m,(1,1.05,.95));ball(0,-.205,.545,.048,l,(1,1.35,.85));ball(0,-.272,.56,.017,d);[ball(q*.042,-.178,.60,.012,d) for q in(-1,1)]
    for q in(-1,1):
        mesh([(q*.035,-.07,.645),(q*.10,-.06,.62),(q*(.085 if ear else .15),-.075,.745 if ear else .56)],[(0,1,2)],m);tube([(q*.065,-.09,.34),(q*.068,-.135,.18),(q*.068,-.13,.02)],.032,m);ball(q*.068,-.155,.02,.036,l,(1,1.3,.6));ball(q*.135,.05,.07,.085,m,(.8,1.4,.9))
    tube([(0,.26,.06),(.04+wag*.10,.38,.10),(.10+wag*.22,.42,.24)],.026,m);ball(0,-.10,.36,.075,l,(.9,.7,1.4));return endgrp(k,(x,y,z),rz,s)
def person(x,y,z,rz=0,s=1.0,shirt='#2f4a6a',pants='#20242c',hair='#14100f',long_=False,hood=False,phone=False,cap_=None,arm=0,skin='#c89470',torch=0,umb=None,face=0):
    # คนยืน หันหน้าไปทาง +y (เราเห็นหลัง) เสื้อยับ ขา รองเท้า
    k=grp();a=mat(shirt,'fabric',var=.2,scale=5);p=mat(pants,'fabric',var=.2,scale=6);sk=mat(skin,'wall',var=.08);h=mat(hair,'fabric',rough=.5,var=.25,scale=14)
    for q in(-1,1):loft([(.06,q*.10,0,.062,.07,.03,5,q),(.45,q*.098,.01,.07,.078,.04,5,q),(.86,q*.085,0,.088,.10,.02,5,q)],p,24);box(q*.10,.05,0,.10,.28,.08,mat('#d8d4c8','gloss',rough=.5),.03)
    loft([(.80,0,0,.17,.12,.03,7,1),(1.0,0,0,.165,.115,.05,7,2),(1.25,0,0,.195,.125,.03,7,1),(1.38,0,0,.19,.10,.02,7,1),(1.45,0,0,.09,.07,0,7,1)],a,36)
    for q in(-1,1):
        if q==arm or arm==2:tube([(q*.18,0,1.38),(q*.27,.10,1.20),(q*.20,.36,1.22)],.052,a);ball(q*.19,.42,1.23,.045,sk)
        else:tube([(q*.18,0,1.38),(q*.25,-.01,1.12),(q*.235,.05,.88)],.050,a);ball(q*.232,.06,.83,.042,sk)
    cyl(0,.0,1.43,.048,.10,sk,seg=16);ball(0,.02,1.62,.098,sk,(.92,1,1.15));ball(0,-.012,1.645,.108,h,(1,1.02,1.08))
    if face:
        dk=mat('#1a100c','gloss',rough=.2,var=0)
        for q in(-1,1):ball(q*.036,.112,1.635,.0125,mat('#f0ece4','gloss',var=0),(1.35,.6,1));ball(q*.036,.119,1.635,.0085,dk,(1,.6,1));tube([(q*.054,.106,1.662),(q*.036,.116,1.668),(q*.020,.117,1.662)],.0045,h)
        ball(0,.122,1.605,.014,sk);tube([(-.024,.106,1.572),(0,.112,1.569),(.024,.106,1.572)],.0045,mat('#8a4a3a','wall',var=0));[ball(q*.090,.02,1.62,.022,sk,(.5,1,1.3)) for q in(-1,1)];[ball(-.07+i*.02,.075,1.71-.02*abs(i-3.5)/3.5,.028,h,(1,.8,1.2)) for i in range(8)]
    if long_:loft([(1.28,0,-.06,.10,.05,.07,9,0),(1.48,0,-.05,.115,.07,.04,9,0),(1.66,0,-.01,.112,.10,0,9,0)],h,30)
    if hood:loft([(1.36,0,-.02,.15,.12,.03,5,0),(1.55,0,-.02,.135,.13,.01,5,0),(1.72,0,.0,.12,.125,0,5,0),(1.79,0,.02,.05,.06,0,5,0)],a,30)
    if cap_:ball(0,0,1.68,.113,mat(cap_,'fabric',var=.1),(1,1.02,.8))
    if torch:ball(.19*(1 if arm!=-1 else -1),.47,1.24,.02,mat('#ffffff','emit',emit=60));
    if umb:
        tube([(.22,.10,1.2),(.22,.06,2.05)],.010,mat('#c8ccd2','metal'));m=bpy.data.materials.new('um');m.use_nodes=True;pp=m.node_tree.nodes['Principled BSDF'];pp.inputs['Base Color'].default_value=(*hx(umb),1);pp.inputs['Alpha'].default_value=.42;pp.inputs['Roughness'].default_value=.1
        n=8;vs=[(.22,.06,2.12)]+[(.22+math.cos(i*math.tau/16)*.62*(1 if i%2==0 else .95),.06+math.sin(i*math.tau/16)*.62,1.84-(.0 if i%2==0 else -.035)) for i in range(16)]+[(.22+math.cos(i*math.tau/16)*.36,.06+math.sin(i*math.tau/16)*.36,2.04) for i in range(16)]
        mesh(vs,[(0,17+i,17+(i+1)%16) for i in range(16)]+[(17+i,1+i,1+(i+1)%16,17+(i+1)%16) for i in range(16)],m,True)
    return endgrp(k,(x,y,z),rz,s)
def bulbs(p0,p1,n,ph,seed=0,power=6,c='#ffc060',s=.35,e=16):
    # สายหลอดไฟแกว่งเบา ๆ
    a2=math.tau*ph;sw=.05*math.sin(a2+seed);P=sag(p0,p1,s,n*4,sw);tube(P,.010,mat('#17181c','fabric',var=0))
    for i in range(n):
        q=P[int((i+.5)*len(P)/n)];f=1 if (i*7+seed)%9 else .55+.45*math.sin(a2*3+i)
        cyl(q[0],q[1],q[2]-.07,.02,.06,mat('#1c1d22','gloss'),seg=10);ball(q[0],q[1],q[2]-.12,.045,mat(c,'emit',emit=e*max(.1,f)))
        if i%2==0 and power:lamp(q[0],q[1],q[2]-.2,power*max(.1,f),c,.06)
