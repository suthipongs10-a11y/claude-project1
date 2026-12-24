# ตัวช่วยของ s19 (สามคนที่ผมรับสาย): รองเท้าหนังขัดเงา พัดลมหลายแบบ กล้วยไม้ รถเก๋งเก่า ห้องแถวไม้ริมน้ำ
from u_s17lib import *
def shoe(x,y,z,rz=0,s=1.0,side=1,c='#3a2016'):
    # รองเท้าหนังผูกเชือก หัวชี้ -y (รวม rz) ยาวราว 30 ซม.
    k=grp();le=mat(c,'gloss',rough=.09,var=.10,scale=5);so=mat('#14100e','gloss',rough=.35,var=.1);inn=mat('#a87a50','fabric',var=.15);wl=mat('#8a5a34','fabric',var=.2)
    # หน้าตัดตามยาว: (y, กึ่งกว้าง, สูง, เอียงเข้าใน)
    S=[(.142,.018,.050,0),(.135,.032,.074,0),(.10,.036,.082,0),(.05,.036,.080,.001),(.01,.036,.078,.003),(-.03,.040,.068,.005),(-.07,.045,.052,.007),(-.11,.045,.043,.008),(-.145,.036,.036,.008),(-.165,.018,.026,.007)]
    n=20;vs=[];fs=[]
    for yy,w,h,o in S:
        for i in range(n):a=math.pi*i/(n-1);vs.append((side*o+math.cos(a)*w*(1+.12*math.sin(a)*(1-math.sin(a))),yy,.018+math.sin(a)**.8*h))
    for j in range(len(S)-1):
        for i in range(n-1):fs.append((j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i))
    fs+=[tuple(range(n)),tuple((len(S)-1)*n+i for i in range(n-1,-1,-1))]
    o=mesh(vs,fs,le,True);b=o.modifiers.new('s','SUBSURF');b.levels=b.render_levels=2
    # ช่องสวมเท้า ลิ้น เชือก ตะเข็บหัวรองเท้า
    ball(0,.075,.098,.030,mat('#120c0a','fabric',var=0),(.88,1.75,.24));ring(0,0,0,.001,.0005,so);t=[(math.cos(q*math.tau/28)*.0285,.075+math.sin(q*math.tau/28)*.055,.0985+.004*math.sin(q*math.tau/28)) for q in range(28)];tube(t,.0042,le,True)
    for i in range(4):yy=.012-i*.018;zz=.099-i*.0085;tube([(-.020,yy,zz-.006),(0,yy-.004,zz+.004),(.020,yy,zz-.006)],.0026,so)
    [tube([(0,.010,.103),(sg*.020,.016,.108),(sg*.028,.004,.098),(sg*.012,-.002,.100)],.0020,so) for sg in(-1,1)]
    tube([(side*.007+math.cos(q*math.pi/12)*.0455,-.088-.010*math.sin(q*math.pi/12),.020+math.sin(q*math.pi/12)**.8*.048) for q in range(13)],.0014,wl)
    # พื้นรองเท้า ส้น
    P=[(yy,w+.0045,o) for yy,w,h,o in S];V=[(side*o-w,yy,z_) for z_ in(.008,.020) for yy,w,o in P]+[(side*o+w,yy,z_) for z_ in(.008,.020) for yy,w,o in P];m=len(P);F_=[]
    for a in range(m-1):F_+=[(a,a+1,m+a+1,m+a),(2*m+a,3*m+a,3*m+a+1,2*m+a+1),(m+a,m+a+1,3*m+a+1,3*m+a),(a,2*m+a,2*m+a+1,a+1)]
    F_+=[(0,m,3*m,2*m),(m-1,3*m-1,4*m-1,2*m-1)];mesh(V,F_,so,True);cyl(0,.100,0,.037,.016,so,seg=28)
    return endgrp(k,(x,y,z),rz,s)
def shoes(x,y,z,rz=0,s=1.0,gap=.048,c='#3a2016'):
    k=grp();[shoe(sd*gap,0,0,0,1,sd,c) for sd in(-1,1)];return endgrp(k,(x,y,z),rz,s)
def fan(x,y,z,R,a,c='#5a9a9a',rz=0,stand=.4,tag=None,on=True,blade=None):
    # พัดลมตั้งโต๊ะ หน้าหัน -y · a = มุมใบพัด (องศา) z = ฐาน
    k=grp();m=mat(c,'gloss',rough=.3,var=.15);st=mat('#aeb6b4','metal',rough=.3,var=.2);dk=mat('#1a1c20','gloss',rough=.4);bl=mat(blade or '#d8e8e4','gloss',rough=.25,var=.05);h=stand+R
    cyl(0,.03,0,R*.62,.035,m,seg=30,bev=.012);cyl(0,.05,.03,.022,h-.06,st,seg=12);cyl(0,.10,h,R*.27,.20,m,rot=(90,0,0),seg=26,bev=.02);ball(.0,-.115,h,R*.15,m,(1,.45,1))
    for q in range(4):
        t0=math.radians(a+q*90);V=[];n=7
        for i in range(n):
            u=.16+.78*i/(n-1);w=(.16+.36*math.sin(u*2.6))
            for sg in(-1,1):t=t0+sg*w*(1.0 if sg>0 else .7);V.append((R*u*math.cos(t),-.04+sg*.022,h+R*u*math.sin(t)))
        mesh(V,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n-1)],bl,True)
    for yy in(-.105,.03):[ring(0,yy,h,R*f,.0035 if f<1 else .009,st) for f in(1,.72,.42)];[tube([(R*.13*math.cos(i*math.tau/18),yy-.012*(yy<0),h+R*.13*math.sin(i*math.tau/18)),(R*.62*math.cos(i*math.tau/18),yy-.018*(yy<0),h+R*.62*math.sin(i*math.tau/18)),(R*math.cos(i*math.tau/18),yy,h+R*math.sin(i*math.tau/18))],.0025,st) for i in range(18)]
    [ball(-.05+.033*i,-R*.62*.8+.02,.040,.011,mat(['#e8504a','#e8e0cc','#e8e0cc','#e8e0cc'][i],'gloss')) for i in range(4)]
    if tag:o=box(R*.55,-.13,h-R*1.02,.085,.004,.055,mat(tag,'fabric',var=.05),0,rot=(0,9,0));tube([(R*.55,-.125,h-R*1.02+.05),(R*.6,-.11,h-R*.78)],.002,dk)
    return endgrp(k,(x,y,z),rz)
def orchid(x,y,z,s=1.0,c='#d86ac0',seed=0,sw=0,pot='#b8683e',n=5,lip='#f0d050',tag=None):
    k=grp();r=random.Random(seed);p=mat(pot,'concrete',var=.3);cyl(0,0,0,.055,.11,p,r2=.080,seg=22);ring(0,0,.11,.080,.009,p,rot=(0,0,0));g=mat('#4a8a4a','fabric',var=.2,scale=5);[ball(r.uniform(-.05,.05),r.uniform(-.05,.05),.115,.02,mat('#5a4030','concrete')) for i in range(6)]
    for i in range(5):
        t=i*1.3+seed;L=r.uniform(.13,.20);P=[(math.cos(t)*L*u,math.sin(t)*L*u*.7,.12+.16*u-.20*u*u) for u in(0,.3,.6,.85,1)];V=[];q=(-math.sin(t),math.cos(t)*.7)
        for j,(a,b,cc) in enumerate(P):w=(.012,.026,.028,.018,.002)[j];V+=[(a-q[0]*w,b-q[1]*w,cc),(a+q[0]*w,b+q[1]*w,cc)]
        o=mesh(V,[(2*j,2*j+1,2*j+3,2*j+2) for j in range(4)],g,True);o.modifiers.new('s','SOLIDIFY').thickness=.004
    sd=1 if seed%2 else -1;P=[(sd*(.02+.20*u**1.6)+sw*u,-.05*u,.12+.42*u-.16*u*u*u) for u in [i/8 for i in range(9)]];tube(P,.0055,mat('#5a7a3a','fabric'));pm=mat(c,'fabric',var=.12,scale=12);pd=mat(lip,'fabric',var=.1)
    for i in range(n):
        a,b,cc=P[8-i] if i<8 else P[1];a+=.012*(1 if i%2 else -1);b-=.02;q=.034*(1-.05*i)
        if i<n-1 or n<4:
            for j in range(5):t=j*math.tau/5+math.pi/2;ball(a+q*.80*math.cos(t),b,cc+q*.80*math.sin(t),q*.62,pm,(.55+.45*abs(math.cos(t)),.20,.55+.45*abs(math.sin(t))))
            ball(a,b-.012,cc-.004,q*.30,pd,(1,.9,1.2))
        else:ball(a,b,cc,.014,pm,(.8,.8,1.2))
    if tag:box(.055,-.075,.10,.045,.003,.065,mat('#f0ead8','fabric',var=.04),0,rot=(-8,0,6))
    return endgrp(k,(x,y,z),0,s)
def sedan(x,y,rz=0,c='#7a8288',head=0,tail=0,inside=0):
    # เก๋งเก่าทรงเหลี่ยม หน้ารถหัน -y
    k=grp();p=mat(c,'gloss',rough=.22,var=.10,scale=2);dk=mat('#14161a','gloss',rough=.35,var=.05);gl=mat('#16222c','gloss',rough=.04,var=0);ch=mat('#c0c6c8','metal',rough=.18,var=.1);rb=mat('#121316','fabric',var=.12)
    V=[];P=[(-2.10,.36,.62,.80),(-2.05,.30,.78,.83),(-.95,.28,.86,.85),(-.72,.28,.87,.86),(1.30,.28,.90,.86),(2.05,.30,.88,.83),(2.14,.38,.74,.80)]
    n=len(P)
    for yy,z0,z1,w in P:V+=[(-w,yy,z0),(-w-.02,yy,z0+(z1-z0)*.55),(-w+.05,yy,z1),(w-.05,yy,z1),(w+.02,yy,z0+(z1-z0)*.55),(w,yy,z0)]
    F_=[]
    for j in range(n-1):F_+=[(j*6+i,j*6+(i+1)%6,(j+1)*6+(i+1)%6,(j+1)*6+i) for i in range(6)]
    F_+=[(0,1,2,3,4,5),tuple((n-1)*6+i for i in range(5,-1,-1))];o=mesh(V,F_,p,False);b=o.modifiers.new('b','BEVEL');b.width=.035;b.segments=3
    # ห้องโดยสาร กระจก เสา หลังคา
    A=[(-.80,.86,.78),(-.28,1.36,.62),(.92,1.38,.62),(1.45,.89,.77)];V=[];[V.extend([(-w,yy,z),(w,yy,z)]) for yy,z,w in A];mesh(V,[(0,1,3,2),(4,5,7,6),(0,2,4,6),(1,7,5,3)],gl);V2=[(-.62,-.30,1.36),(.62,-.30,1.36),(.62,.94,1.38),(-.62,.94,1.38)];o=mesh([(a,b_,cc+d) for d in(0,.05) for a,b_,cc in V2],[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],p);b=o.modifiers.new('b','BEVEL');b.width=.03;b.segments=3
    for s in(-1,1):
        [tube([(s*w0,y0,z0),(s*w1,y1,z1)],.028,p) for w0,y0,z0,w1,y1,z1 in((.79,-.80,.87,.63,-.29,1.38),(.78,1.45,.90,.63,.93,1.40),(.80,.32,.88,.64,.30,1.39))]
        box(s*.86,.32,.42,.012,.010,.44,dk,0);box(s*.86,-.62,.42,.012,.010,.44,dk,0);[box(s*.875,yy,.72,.02,.13,.028,ch,.006) for yy in(.18,1.12)];box(s*.875,0,.55,.014,3.7,.028,ch,.004);box(s*.92,-.62,.90,.14,.09,.10,p,.03)
        for yy in(-1.34,1.32):cyl(s*.76,yy,.31,.31,.20,rb,rot=(0,90,0),seg=36,bev=.02);cyl(s*.865,yy,.31,.19,.02,ch,rot=(0,90,0),seg=28,bev=.006);cyl(s*.868,yy,.31,.35,.012,dk,rot=(0,90,0),seg=36)
        box(s*.60,-2.115,.56,.30,.05,.15,mat('#fff0c8','emit',emit=.35+head),.02);box(s*.80,-2.09,.56,.09,.06,.13,mat('#e08a30','gloss',rough=.2),.01);box(s*.62,2.14,.58,.34,.04,.14,mat('#d82a20','emit',emit=.18+tail),.015)
    box(0,-2.12,.56,.82,.04,.15,dk,.008);[box(0,-2.145,.575+i*.034,.80,.012,.010,ch,0) for i in range(4)];box(0,-2.17,.36,1.74,.12,.13,dk,.03);box(0,2.17,.38,1.74,.12,.14,dk,.03);box(0,-2.235,.38,.34,.012,.10,mat('#e4e0d2','wall',var=.06),.004)
    [tube([(s*.10,-.86,.885),(s*.42,-.66,1.00)],.008,dk) for s in(-1,1)]
    if inside:lamp(0,.2,1.15,inside,'#ffd8a0',.2)
    return endgrp(k,(x,y,0),rz)
