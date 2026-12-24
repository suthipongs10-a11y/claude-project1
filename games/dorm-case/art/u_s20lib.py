# ตัวช่วยของ s20 (เสียงของคุณ): คนนั่งหันหน้ามาทางเรา เก้าอี้พลาสติก จักรเย็บผ้าเท้าเหยียบ ถุงผ้า
from u_s17lib import *
SK=('#c89470','#b07a54','#d8aa82','#a06c48','#c08a62')
def pchair(x,y,rz=0,c='#3a6a9a'):
    # เก้าอี้พลาสติกมีพนัก หันหน้าไป -y
    k=grp();m=mat(c,'gloss',rough=.35,var=.10);box(0,0,.42,.42,.40,.03,m,.02);box(0,.20,.45,.40,.03,.46,m,.03,rot=(-8,0,0));[box(0,.185+.0*i,.60+i*.10,.30,.012,.03,mat('#1a2026','gloss',rough=.5),.004) for i in range(2)];[tube([(a*.17,b*.16,.42),(a*.21,b*.20,0)],.018,m) for a in(-1,1) for b in(-1,1)];return endgrp(k,(x,y,0),rz)
def sitter(x,y,seed,ph=0,rz=0,z=.42,turn=0,nod=0,look=0,old=None,hold=None,long_=None,shirt=None):
    # คนนั่งหันหน้าไป -y (เห็นหน้า) hold: paper phone bag none
    r=random.Random(seed*7+3);old=r.random()<.55 if old is None else old;long_=r.random()<.45 if long_ is None else long_;hold=hold or r.choice(['paper','paper','phone','bag','none'])
    sh=mat(shirt or r.choice(['#8a4a3e','#3f6a8a','#5a7a52','#a8803a','#6a5a86','#b86a5a','#4a7a78','#8a8478','#9a5a78','#3a4a6a']),'fabric',var=.22,scale=5);pt=mat(r.choice(['#24282e','#3a3230','#2c3444','#4a4238']),'fabric',var=.2);sk=mat(r.choice(SK),'wall',var=.07);hr=mat(r.choice(['#9a968e','#c8c4ba','#6a6660']) if old else r.choice(['#17110f','#241811','#120f12']),'fabric',rough=.5,var=.2,scale=14);dk=mat('#1a100c','gloss',rough=.25,var=0)
    k=grp()
    for s in(-1,1):
        tube([(s*.09,.02,z+.09),(s*.11,-.24,z+.09),(s*.11,-.40,z+.06)],.075,pt);tube([(s*.11,-.40,z+.06),(s*.115,-.40,.25),(s*.115,-.37,.07)],.060,pt);box(s*.115,-.44,0,.09,.23,.065,mat(r.choice(['#e0dcd0','#2a2420','#6a4a34']),'gloss',rough=.5),.025)
    w=r.uniform(.94,1.12);loft([(z+.02,0,.02,.18*w,.13,.03,6,seed),(z+.24,0,.02,.175*w,.125,.04,6,seed),(z+.44,0,.01,.19*w,.115,.02,6,seed),(z+.54,0,.01,.14*w,.085,.01,6,seed),(z+.60,0,.0,.06,.055,0,6,0)],sh,32)
    hy=-.27 if hold!='none' else -.22;hz=z+.20 if hold!='none' else z+.15
    for s in(-1,1):tube([(s*.17*w,.01,z+.50),(s*.235*w,-.04,z+.28),(s*.11,hy+.03,hz)],.043,sh);ball(s*.085,hy,hz,.036,sk)
    if hold=='paper':box(0,hy-.02,hz+.01,.20,.006,.27,mat('#f4efe0','fabric',var=.04),0,rot=(-24,0,r.uniform(-6,6)));[box(0,hy-.030-.0118*q,hz+.05+.026*q,.13,.004,.005,mat('#7a8088','fabric',var=0),0,rot=(-24,0,0)) for q in range(5)]
    elif hold=='phone':
        p=.75+.25*math.sin(math.tau*(ph+r.random()));box(0,hy-.02,hz+.02,.075,.010,.145,dk,.006,rot=(-30,0,0));box(0,hy+.0,hz+.03,.064,.004,.125,mat('#a8e4ff','emit',emit=round(2.6*p,2)),0,rot=(-30,0,0));lamp(0,hy+.05,hz+.12,round(1.1*p,2),'#a8dcff',.05)
    elif hold=='bag':box(0,-.20,z+.12,.28,.13,.22,mat(r.choice(['#7a4a3a','#3a5a4a','#a8884a']),'fabric',var=.2),.04);tube([(-.07,-.22,z+.33),(-.05,-.24,z+.44),(.05,-.24,z+.44),(.07,-.22,z+.33)],.008,dk)
    cyl(0,.0,z+.57,.046,.09,sk,seg=16);h=grp();ball(0,-.02,.0,.098,sk,(.92,1,1.16));ball(0,.018,.030,.107,hr,(1.0,1.0,1.06));[ball(-.07+i*.02,-.075,.088-.02*abs(i-3.5)/3.5,.026,hr,(1,.8,1.1)) for i in range(8)]
    for s in(-1,1):ball(s*.036,-.110,.014,.0125,mat('#f0ece4','gloss',var=0),(1.35,.6,1));ball(s*.036+look*.004,-.117,.014,.0085,dk,(1,.6,1));tube([(s*.054,-.104,.042),(s*.036,-.114,.045),(s*.020,-.115,.038)],.0045,hr);ball(s*.090,-.02,.0,.021,sk,(.5,1,1.3))
    ball(0,-.120,-.018,.014,sk);tube([(-.022,-.106,-.050),(0,-.111,-.047),(.022,-.106,-.050)],.0045,mat('#7a4034','wall',var=0))
    if old and r.random()<.7:g=mat('#2a2420','gloss',rough=.2);[ring(s*.037,-.122,.012,.024,.0028,g) for s in(-1,1)];tube([(-.013,-.124,.014),(.013,-.124,.014)],.0028,g)
    if long_:loft([(-.24,0,.045,.10,.05,.06,9,seed),(-.08,0,.045,.112,.07,.03,9,seed),(.06,0,.025,.110,.09,0,9,seed)],hr,28)
    e=endgrp(h,(0,-.005,z+.71),turn);e.rotation_euler=(math.radians(nod),0,math.radians(turn));return endgrp(k,(x,y,0),rz)
def sewing(x,y,z,rz=0,a=0,s=1.0,cl='#28345e'):
    # จักรเท้าเหยียบ: หัวจักรดำลายทอง ล้อหมุน เข็มขึ้นลง ผ้าไหลผ่าน · a = องศาของล้อ
    k=grp();bk=mat('#101216','gloss',rough=.14,var=.05);gd=mat('#d8ae54','metal',rough=.18,var=.1);wd=mat('#7a4a2e','wood',rough=.3,var=.3);ir=mat('#1c1e22','metal',rough=.4,var=.2);st=mat('#c8ccd0','metal',rough=.2);t=math.radians(a)
    box(0,0,.72,1.12,.50,.045,wd,.010);[box(x_,0,.52,.24,.42,.19,wd,.008) for x_ in(-.43,.43)];[ball(x_,-.225,.615,.014,gd) for x_ in(-.43,.43)]
    for s_ in(-1,1):tube([(s_*.46,-.18,0),(s_*.40,-.04,.30),(s_*.46,-.16,.70)],.016,ir);tube([(s_*.46,.18,0),(s_*.40,.04,.30),(s_*.46,.16,.70)],.016,ir);ring(s_*.42,0,.30,.09,.008,ir,rot=(0,90,0))
    tube([(-.42,0,.30),(.42,0,.30)],.014,ir);box(0,-.02,.10+.012*math.sin(t),.40,.27,.018,ir,.006,rot=(9*math.sin(t),0,0));[box(0,-.12+i*.05,.118,.34,.014,.006,ir,0,rot=(9*math.sin(t),0,0)) for i in range(5)];ring(.36,.02,.28,.155,.012,ir,rot=(0,90,0));[tube([(.36,.02,.28),(.36,.02+.15*math.cos(t+q*math.tau/5),.28+.15*math.sin(t+q*math.tau/5))],.006,ir) for q in range(5)]
    box(0,.03,.765,.46,.18,.030,bk,.010);box(.15,.03,.79,.085,.10,.17,bk,.03);box(-.01,.03,.93,.37,.085,.085,bk,.035);box(-.175,.03,.815,.060,.075,.17,bk,.020);[box(-.02+i*.055,-.0155,.965,.034,.002,.016,gd,0,rot=(0,20*(1 if i%2 else -1),0)) for i in range(4)];ring(.225,.03,.955,.066,.013,bk,rot=(0,90,0));cyl(.215,.03,.955,.020,.05,st,rot=(0,90,0),seg=18);[tube([(.226,.03,.955),(.226,.03+.062*math.cos(t+q*math.tau/3),.955+.062*math.sin(t+q*math.tau/3))],.006,gd) for q in range(3)]
    n=.018*math.sin(t*2);cyl(-.175,.03,.785+n,.0035,.06,st,seg=8);box(-.175,.022,.796,.030,.045,.004,st,0);cyl(-.05,.05,1.015,.016,.055,mat('#28407a','fabric',var=.05),seg=18);cyl(-.05,.05,1.010,.022,.006,wd,seg=18);tube([(-.05,.03,1.045),(-.13,.0,1.03),(-.176,-.015,.98),(-.176,.02,.86)],.0014,mat('#5a78c8','fabric',var=0));V=[];N=14
    for j in range(5):
        for i in range(N+1):u=i/N;V.append((-.52+u*.46,-.24+j*.085,.800+.012*math.sin(u*9+j+t*.25)-.10*max(0,.25-u)**1.0*(1.4 if j<2 else .8)))
    mesh(V,[(j*(N+1)+i,j*(N+1)+i+1,(j+1)*(N+1)+i+1,(j+1)*(N+1)+i) for j in range(4) for i in range(N)],mat(cl,'fabric',rough=.8,var=.15,scale=9),True);return endgrp(k,(x,y,z),rz,s)
def pouch(x,y,z,rz=0,c='#c86a7a',seed=0,s=1.0):
    k=grp();r=random.Random(seed);m=mat(c,'fabric',rough=.7,var=.22,scale=16);w=.10;loft([(.0,0,0,.055,.030,.05,5,seed),(.03,0,0,.080,.042,.05,5,seed),(.10,0,0,.076,.040,.06,6,seed),(.145,0,0,.036,.022,.14,9,seed),(.175,0,0,.060,.032,.20,9,seed)],m,34);nv=mat('#28407a','fabric',var=.05);[ring(0,0,.146+q*.0045,.034,.0026,nv,rot=(0,0,0)) for q in range(3)];tube([(.03,-.02,.148),(.055,-.045,.12),(.050,-.05,.085+.01*r.random())],.0025,nv);return endgrp(k,(x,y,z),rz,s)
