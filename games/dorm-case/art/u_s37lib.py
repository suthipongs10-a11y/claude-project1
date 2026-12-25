# ชิ้นส่วนตอน 37 (กลางคืนทั้งตอน): ถังแดงใส่เชื้อไฟ เชือกแดงกันเขต เต็นท์พยาบาล มอเตอร์ไซค์คันเก่า จานสังกะสี
from u_s36lib import *
from u_f2lib import dog,person,wet
def fdrum(x,y,z=0,c='#a83226',s=1.0,seed=0):
    m=mat(c,'metal',rough=.42,var=.38);k=grp();cyl(0,0,0,.27,.80,m,seg=36,bev=.012);[ring(0,0,h,.275,.014,m,rot=(0,0,0)) for h in(.03,.27,.53,.79)];cyl(0,0,.79,.245,.008,mat('#6a1e18','metal',rough=.5,var=.4),seg=32);cyl(.12,.04,.797,.035,.02,mat('#c0c6c4','metal',rough=.3),seg=16)
    return endgrp(k,(x,y,z),seed*47,s)
def redrope(pts,h=.78,sag=.14,ph=0):
    pm=mat('#8a8f90','metal',rough=.35,var=.3);rm=mat('#c8281e','fabric',rough=.7,var=.12);bs=mat('#2a2c2e','metal',rough=.6)
    for x,y in pts:cyl(x,y,0,.012,h+.04,pm,seg=12);cyl(x,y,0,.12,.03,bs,seg=22);ball(x,y,h+.05,.026,rm)
    for i,((a,b),(c,d)) in enumerate(zip(pts,pts[1:])):tube([(a+(c-a)*t+.02*math.sin(math.tau*ph+i)*math.sin(math.pi*t),b+(d-b)*t,h-sag*math.sin(math.pi*t)) for t in[j/10 for j in range(11)]],.013,rm)
def rtent(x,y,rz=0,ph=0,w=2.6,d=2.2,h=2.0,c='#dfe4dc',on=9):
    # เต็นท์ผ้าใบเปิดหน้า ไฟอุ่นข้างใน เตียงสนาม
    k=grp();tn=mat(c,'fabric',var=.14,scale=2);st=mat('#a8b0b2','metal',rough=.35);a2=math.tau*ph
    [tube([(p*w/2,q*d/2,0),(p*w/2,q*d/2,h)],.022,st) for p in(-1,1) for q in(-1,1)];vs=[]
    for i in range(11):
        for j in range(7):X=-w/2-.08+i*(w+.16)/10;Y=-d/2-.12+j*(d+.24)/6;vs.append((X,Y,h+.55*(1-abs(X)/(w/2+.08))-.03*math.sin(j*math.pi/6)+.012*math.sin(a2+i+j)))
    mesh(vs,[(i*7+j,(i+1)*7+j,(i+1)*7+j+1,i*7+j+1) for i in range(10) for j in range(6)],tn,True)
    cloth(-w/2,d/2,h,w,h,tn,ph,.02,4,3);[mesh([(q*w/2,-d/2,0),(q*w/2,d/2,0),(q*w/2,d/2,h),(q*w/2,-d/2,h)],[(0,1,2,3)],tn) for q in(1,)]
    cs=mat('#c8281e','fabric',var=.05);X=-w*.27;box(X,d/2-.06,1.20,.34,.012,.11,cs,.004);box(X,d/2-.06,1.085,.11,.012,.34,cs,.004)
    box(.45,.35,.42,1.45,.62,.09,mat('#c8ccc0','fabric',var=.15),.03);[tube([(.45+p*.62,.35+q*.24,0),(.45-p*.3,.35+q*.24,.42)],.015,st) for p in(-1,1) for q in(-1,1)];box(.98,.35,.50,.32,.46,.10,mat('#eceade','fabric',var=.08),.045)
    box(-.75,.5,.62,.6,.42,.03,st,.006);[cyl(-.95+i*.13,.5,.65,.03,.10+.03*(i%2),mat(('#8a5a2a','#d8dcd4','#4a7a8a')[i%3],'glass'),seg=14) for i in range(4)];ball(0,-.1,h-.05,.055,mat('#ffd8a0','emit',emit=on));return endgrp(k,(x,y,0),rz)
def mcycle(x,y,z=0,rz=0,c='#7a2a24',s=1.0,lean=7):
    # รถครอบครัวคันเก่า หัวไป +x
    k=grp();rb=mat('#15161a','fabric',var=.15);st=mat('#a4acae','metal',rough=.3,var=.35);pt=mat(c,'gloss',rough=.32,var=.28);dk=mat('#1c1e22','gloss',rough=.5);sd=mat('#24201e','fabric',rough=.7,var=.2)
    for xx in(-.60,.62):
        ring(xx,0,.29,.255,.045,rb,rot=(90,0,0));ring(xx,0,.29,.205,.013,st,rot=(90,0,0));cyl(xx,.05,.29,.05,.10,st,rot=(90,0,0),seg=20)
        [tube([(xx,0,.29),(xx+.2*math.cos(a),.0,.29+.2*math.sin(a))],.004,st) for a in[i*math.tau/14 for i in range(14)]]
    [tube([(.62,q*.075,.29),(.47,q*.075,.80)],.022,st) for q in(-1,1)];tube([(.47,0,.80),(.42,0,.98)],.03,dk);tube([(.36,-.31,1.03),(.42,-.16,1.02),(.44,0,.98),(.42,.16,1.02),(.36,.31,1.03)],.014,st);[tube([(.36,q*.31,1.03),(.30,q*.38,1.02)],.022,rb) for q in(-1,1)]
    box(.47,0,.80,.16,.17,.20,pt,.06);cyl(.60,0,.90,.075,.05,mat('#d8d8c8','glass'),rot=(0,90,0),seg=24);ring(.60,0,.90,.075,.010,st,rot=(0,90,0))
    [box(.33,q*.17,.32,.10,.05,.46,pt,.03,rot=(0,-14,0)) for q in(-1,1)];tube([(.42,0,.80),(.18,0,.42),(-.20,0,.42),(-.34,0,.58)],.055,pt);box(-.30,0,.54,.52,.20,.14,pt,.05);box(-.27,0,.68,.62,.22,.09,sd,.045);box(.02,0,.24,.34,.20,.20,st,.04);cyl(.05,.10,.31,.075,.05,dk,rot=(90,0,0),seg=22)
    box(.62,0,.55,.40,.11,.02,pt,.01);box(-.66,0,.60,.34,.13,.02,pt,.01,rot=(0,14,0));box(-.82,0,.56,.03,.10,.06,mat('#a02a20','gloss',rough=.2),.012);tube([(.0,-.13,.22),(-.40,-.15,.22),(-.82,-.15,.27)],.036,st);tube([(-.05,.13,.22),(-.12,.34,.02)],.013,dk);[tube([(-.72,q*.09,.72),(-.50,q*.09,.72)],.010,st) for q in(-1,1)]
    e=endgrp(k,(x,y,z),rz,s);e.rotation_euler[0]=math.radians(lean);return e
def dish(x,y,z=0,up=0,rice=0,seed=0):
    w=mat('#cfd6d6','gloss',rough=.22,var=.15);b=mat('#2f5a8a','gloss',rough=.3)
    if up:cyl(x,y,z,.06,.018,w,seg=26,r2=.125);ring(x,y,z+.02,.125,.006,b,rot=(0,0,0))
    else:cyl(x,y,z,.125,.022,w,seg=30,r2=.066);ring(x,y,z+.004,.125,.006,b,rot=(0,0,0))
    if rice:
        r=random.Random(seed);m=mat('#f4f0e4','fabric',var=.1);ball(x,y,z+.03,.075,m,(1,1,.45));[ball(x+.10+r.uniform(0,.20),y-.04+r.uniform(-.12,.08),z+.004,.009,m,(1.5,1,.7)) for _ in range(26)]
