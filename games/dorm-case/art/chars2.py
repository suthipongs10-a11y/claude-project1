# ตัวละครตอน s12 สิบคน · ใช้แบบเดียวกับ chars.py: python chars2.py <id ...> ตัวอย่าง · a = 8 เฟรม · c = ซ้อนฉากหลังรวมเป็นแถบ
# เฟรม ท่า และจังหวะมาจาก chars.py ทั้งหมด ทุกคนขยับเหมือนกัน
import sys,json,math,random
import chars,plib
from chars import *
from blib import box,ball,tube,cyl
from PIL import Image
K2=[]
def ch2(k):
    def d(f):chars.C[k]=f;K2.append(k);return f
    return d
# กล้อง/แสงรายคน: ใส่ B.cam แล้วส่งต่อให้ studio
def _studio(B,**k):return plib.studio(B,**{**k,**getattr(B,'cam',{})})
chars.studio=_studio
# ---------- ของใช้และเครื่องแต่งกาย ----------
def open_shirt(B,col,off=.019,gap=.026,flare=.19):
    # เสื้อคลุมเชิ้ตเปิดหน้า มีปกและสาบ
    m=mat(col,'fabric',var=.12,scale=40);sh=shell(B,m,off=off,neck=lambda x,y,q:q<.05 and not(math.hypot(x,y-.004)<.072 and q>-.04) and not(y<.02 and abs(x)<gap+max(0,q+.22)*flare),seed=4,relax=30,folds=.007,thick=.005)
    bv=B.bv=bvh_of(sh);z=B.nk[2]
    for s in(-1,1):
        L=[front(bv,s*(gap+max(0,q+.22)*flare+.010),z+q,.004) for q in np.linspace(-.05,-.40,24)];tube([tuple(p) for p in L if p is not None],.0042,mat(col,'fabric',var=.05))
    collar(B,mat(col,'fabric',var=.12,scale=40),gap=38,bv=bv,h=.026,drop=.056,flare=.024);return bv
def stitches(bv,B,x,z,n,col,dx=.0085):
    m=mat(col,'fabric',var=0)
    for i in range(n):
        p=front(bv,x+i*dx,B.nk[2]+z,.0075)
        if p is not None:box(p[0],p[1],p[2],dx*.55,.0016,.0018,m,.0004)
def polo(B,col,ccol):
    bv=shirt(B,col,btn=None,open_=.012,ccol=ccol);z=B.nk[2];strip_on(bv,0,z-.075,0,z-.19,.028,.028,mat(ccol,'fabric',var=.1),off=.0035,thick=.002);buttons(bv,B,mat('#e8dcc4','gloss',var=0),z0=-.095,z1=-.17,n=3,r=.0045);return bv
def towel(B,bv,col='#cfd3cc',stripe='#3f6f86'):
    z=B.nk[2];m=mat(col,'fabric',var=.35,scale=160)
    def side(s):
        P=[front(bv,s*x,z+q,.014) for x,q in((.040,-.155),(.047,-.11),(.056,-.070),(.064,-.035))];P=[p for p in P if p is not None]
        for a in(52,80,115,150):
            c,d,r=plib.neckr(B,math.radians(a*s),z+.004);r=max(.05,min(r,.085));P.append(c+d*(r+.020)+[0,0,-.012+.028*(a-52)/98])
        return P
    L=side(-1);R=side(1);c,d,r=plib.neckr(B,math.pi,z+.03);path=L+[c+d*(max(.05,min(r,.085))+.02)]+R[::-1]
    tube([tuple(p) for p in path],.017,m)
    for P in(L,R):
        a,b=P[0],P[1];ball(*a,.0172,m)
        tube([tuple(a*.55+b*.45+[0,-.0012,0]),tuple(a*.35+b*.65+[0,-.0012,0])],.0176,mat(stripe,'fabric',var=.2,scale=90))
def cap_back(B,col,peak):
    # หมวกแก๊ปดันไปข้างหลัง ไม่มีตรา
    m=mat(col,'fabric',var=.18,scale=30)
    def pt(a,r,z,e=0):
        f=math.cos(a);return B.at((math.sin(a)*r*.86,.090-f*r*1.04,z+.024*f*min(1,r/.09)))
    R=[[pt(a,r,z) for a in np.linspace(0,2*math.pi,48,endpoint=False)] for z,r in((.050,.101),(.070,.104),(.090,.108),(.108,.104),(.124,.086),(.134,.052),(.138,.006))];grid(R,m,.003,cyc=True)
    grid([[B.at((math.sin(a)*(.100+e)*.86,.090-math.cos(a)*(.100+e)*1.04,.050+.024*math.cos(a)+e*.55-.008*math.sin(a)**2)) for a in np.linspace(-.95,.95,24)] for e in(0,.018,.034,.046)],mat(peak,'fabric',var=.15),.004)
    ball(*B.at((0,.090,.140)),.007,mat(peak,'fabric',var=0),(1,1,.5))
def jacket(B,col,trim):
    m=mat(col,'fabric',var=.14,scale=24);sh=shell(B,m,off=.018,neck=neckline(r=.068,v=.050,w=.45),seed=6,relax=30,folds=.008,thick=.006);bv=B.bv=bvh_of(sh);z=B.nk[2]
    collar(B,m,gap=20,h=.042,drop=.012,flare=.006,tip=.002,back=.008,bv=bv)
    tm=mat(trim,'metal',rough=.35,var=0);strip_on(bv,0,z-.068,0,z-.40,.008,.008,tm,off=.004);p=front(bv,0,z-.082,.01)
    if p is not None:box(p[0],p[1],p[2],.008,.004,.018,tm,.001)
    for s in(-1,1):strip_on(bv,s*.052,z-.040,s*.150,z-.085,.006,.006,mat('#8a1e26','fabric',var=0),n=16,off=.004,thick=.002)
    return bv
def whistle(B,bv,col='#c0392b'):
    z=B.nk[2];m=mat(col,'fabric',var=.05)
    for s in(-1,1):strip_on(bv,s*.050,z-.008,s*.008,z-.060,.0065,.0065,m,n=16,off=.010,thick=.002)
    p=front(bv,0,z-.068,.017)
    if p is not None:
        w=mat('#d8dce4','metal',rough=.22,var=0);x,y,q=p;tube([(x-.014,y,q-.004),(x+.008,y,q-.004)],.0095,w);ball(x-.014,y,q-.004,.0095,w);box(x+.015,y,q,.022,.012,.008,w,.002);tube([(x-.006,y,q+.004),(x,y,q+.013),(x+.005,y,q+.004)],.0018,w)
def football(B,col,trim):
    bv=tee(B,col,v=.058,r=.066);z=B.nk[2];m=mat(trim,'fabric',var=.08)
    for s in(-1,1):
        for d in(0,.016):strip_on(bv,s*(.066+d),z-.030-d*.3,s*(.092+d),z-.22,.0075,.0075,m,n=20,off=.003,thick=.0015)
    L=[front(bv,x,z-.062+.040*(abs(x)/.045)**1.2,.0065) for x in np.linspace(-.045,.045,17)];tube([tuple(p) for p in L if p is not None],.0045,m);return bv
def big_hood(B,col,cord):
    m=mat(col,'fabric',var=.3,scale=110);sh=shell(B,m,off=.030,neck=neckline(r=.074,v=.040,w=.45),seed=9,relax=36,folds=.016,thick=.008);z=B.nk[2];R=[]
    for u in np.linspace(0,1,9):
        a_=u*math.pi*1.25-.35;r=.032;row=[]
        for a in np.radians(np.linspace(16,344,41)):
            f=(1+math.cos(a))/2;k=1+(1-f)*1.0;d=np.array([math.sin(a),-math.cos(a),0]);row.append(np.array([0,B.nk[1]+.008,z-.048*f**1.3+.020*(1-f)])+d*(.082+r*k*math.cos(a_)*.8)+np.array([0,0,1])*(r*k*math.sin(a_)))
        R.append(row)
    grid(R,m,.006);bv=B.bv=bvh_of(sh)
    for s in(-1,1):
        P=[front(bv,s*(.026+.003*math.sin(q*40)),z-.070-q,.007) for q in np.linspace(0,.11,9)];P=[p for p in P if p is not None];tube([tuple(p) for p in P],.0026,mat(cord,'fabric',var=0))
        if P:ball(*P[-1],.0045,mat(cord,'fabric',var=0),(1,1,1.6))
def halfrim(B,col,r=.0225,y=-.022,z=-.001):
    m=mat(col,'metal',rough=.3,var=0);S=B.loc(np.array([e[0] for e in B.eye]));ex=abs(S[:,0]).mean()+.001
    def lp(s,a):
        c,q=math.cos(a),math.sin(a);return (s*ex+math.copysign(abs(c)**(2/3.2),c)*r,y+.004*(c*s*.5+.5)**2,z+math.copysign(abs(q)**(2/3.2),q)*r*.68)
    for s in(-1,1):
        tube([tuple(B.at(lp(s,a))) for a in np.linspace(-.12,math.pi+.12,24)],.00165,m)
        tube([tuple(B.at(lp(s,a))) for a in np.linspace(math.pi+.12,2*math.pi-.12,20)],.00042,m)
        tube([tuple(B.at(p)) for p in((s*(ex+r),y+.003,z+.006),(s*(ex+r+.012),y+.012,z+.007),(s*.079,.05,z+.006),(s*.079,.090,z+.002))],.001,m)
        g=mat('#dfeaf5','glass',var=0);g.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value=.10;plib.mesh('lens',np.array([B.at(lp(s,a)) for a in np.linspace(0,2*math.pi,36,endpoint=False)]),[list(range(36))],g,sub=0,smooth=False)
    tube([tuple(B.at((x,y-.003,z+.010+.002*(1-(x/.009)**2)))) for x in np.linspace(-(ex-r),ex-r,9)],.0012,m)
def flowers(B,bv,cols,heart,skip=(9,9),n=90):
    # ตำแหน่งดอกเลือกก่อนโดยไม่ขึ้นกับรูปผ้า ดอกจึงไม่กระโดดระหว่างเฟรม
    r=random.Random(11);z=B.nk[2];P=[];M=[mat(c,'fabric',var=0) for c in cols];H=mat(heart,'fabric',var=0)
    for _ in range(1500):
        x,q,w=r.uniform(-.18,.18),r.uniform(-.20,-.035),r.random()*6
        if len(P)<n and not any(math.hypot(x-a,q-b)<.027 for a,b,_w in P):P.append((x,q,w))
    for i,(x,q,w) in enumerate(P):
        if skip[0]<x<skip[1]:continue
        p=front(bv,x,z+q,.001)
        if p is None or p[1]>B.nk[1]:continue
        h=bv.find_nearest(Vector(p));nn=np.array(h[1]);c=np.array(h[0])+nn*.0012;t=np.cross(nn,[0,0,1]);t/=np.linalg.norm(t)+1e-9;u=np.cross(t,nn);m=M[i%len(M)]
        for k in range(5):
            d=t*math.cos(k*1.257+w)+u*math.sin(k*1.257+w);ball(*(c+d*.0058),.0046,m,(1,.35,1))
        ball(*(c+nn*.001),.0032,H,(1,.5,1))
def checkcloth(B,bv,s=-1,cols=('#8e2b2e','#e6dccb','#2c3550')):
    # ผ้าขาวม้าพาดบ่า: จากหลังบ่าข้ามลงมาด้านหน้า ลายตารางจากสีรายช่อง
    z=B.nk[2];xc=.108;W=.072;nu=15;rows=[]
    def down(x,y):
        h=bv.ray_cast(Vector((x,y,z+.005)),Vector((0,0,-1)),1)
        if h[0] is not None and h[0].z>z-.08:return np.array(h[0])+np.array(h[1])*.007
        h=B.bvh.ray_cast(Vector((x,y,z+.005)),Vector((0,0,-1)),1);return None if h[0] is None else np.array(h[0])+np.array(h[1])*.017
    for y in np.linspace(.050,-.012,6):
        row=[down(s*(xc+a),B.nk[1]+y) for a in np.linspace(-W/2,W/2,nu)]
        if all(p is not None for p in row):rows.append(row)
    top=min(p[2] for p in rows[-1])
    for q in np.linspace(top-.012,z-.30,24):
        t=(top-q)/.3;row=[front(bv,s*(xc-.028*min(1,t)+a*(1-.15*t)),q,.008+.002*math.sin(a*230)) for a in np.linspace(-W/2,W/2,nu)]
        if all(p is not None for p in row):rows.append(row)
    M=[mat(c,'fabric',var=.12,scale=60) for c in cols];o=grid(rows,M[0],.0045,sub=1)
    for m in M[1:]:o.data.materials.append(m)
    for i,f in enumerate(o.data.polygons):
        j,k=divmod(i,nu-1);a=(k%5)>=3;b=(j%4)>=2;f.material_index=2 if a and b else (0 if a or b else 1)
def brimhat(B,col,band):
    m=mat(col,'fabric',var=.2,scale=26)
    def ring(r,zz,tilt=0,sx=.88):
        return [B.at((math.sin(a)*r*sx,.088-math.cos(a)*r*1.04,zz+tilt*math.cos(a))) for a in np.linspace(0,2*math.pi,56,endpoint=False)]
    grid([ring(r,q,.006) for q,r in((.060,.100),(.085,.101),(.112,.096),(.130,.083),(.137,.050),(.130,.006))],m,.003,cyc=True)
    grid([ring(.098,.060,.006),ring(.118,.058,.012),ring(.138,.054,.018),ring(.154,.050,.022)],m,.0035,cyc=True)
    tube([tuple(p) for p in ring(.103,.072,.006)],.0058,mat(band,'fabric',var=.1),True)
def armband(B,bv,side,col,edge,z0=-.086,h=.034):
    # ปลอกแขนคาดรอบต้นแขนด้านนอก วางแนบผิวเสื้อ
    R=[]
    for q in np.linspace(z0,z0-h,4):
        row=[]
        for g in np.radians(np.linspace(8,150,30)):
            c=np.array([side*.098,B.nk[1]-.018,B.nk[2]+q]);d=np.array([side*math.sin(g),-math.cos(g),0]);hit=bv.ray_cast(Vector(c+d*.2),Vector(-d),.2)
            row.append(c+d*((.2-hit[3] if hit[0] is not None else .05)+.0045))
        R.append(row)
    grid(R,mat(col,'fabric',var=.08),.003)
    for r_ in(R[0],R[-1]):tube([tuple(p) for p in r_],.003,mat(edge,'fabric',var=0))
def numtag(B,bv,x,z):
    # ป้ายค่าย มีแค่เลข 17
    Z=B.nk[2]+z;p=front(bv,x,Z,.010)
    for s in(-1,1):strip_on(bv,s*.052,B.nk[2]-.012,x+s*.014,Z+.022,.0045,.0045,mat('#2f6f9a','fabric',var=0),n=12,off=.006,thick=.0015)
    if p is None:return
    X,Y,Zc=p;Y-=.004;box(X,Y,Zc,.054,.004,.040,mat('#f2efe4','fabric',var=.04),.003);ink=mat('#101624','fabric',var=0);Y-=.004
    def ln(*q):
        for a,b in zip(q,q[1:]):tube([(X+a[0],Y,Zc+a[1]),(X+b[0],Y,Zc+b[1])],.0022,ink)
        for a in q:ball(X+a[0],Y,Zc+a[1],.0022,ink)
    ln((-.015,.006),(-.009,.012),(-.009,-.012));ln((.001,.012),(.016,.012),(.006,-.012))
# ---------- รายชื่อ ----------
@ch2('nawin')
def _(a):
    B=body('m',0,-.45,{'eyes/lr-eye-scale-incr':.45,'chin/chin-width-decr':.3,'chin/chin-jaw-drop-decr':.1,'nose/nose-scale-horiz-decr':.5,'neck/neck-scale-vert-incr':.35,'neck/neck-scale-horiz-decr':.3,'head/head-oval':.5,'mouth/mouth-lowerlip-volume-incr':.2},a.ex({**smile(.3),'eyebrows-left-inner-up':.2,'eyebrows-right-inner-up':.2}),SK['light'],yaw=a.yaw-5,pitch=a.pitch,roll=2,**a.k)
    hair(B,short(.026,.082,.026,.8,.012,edge=.044),'#0d0908',n=14000,nclump=480);brows(B,arch=.0035,thick=.0048);tee(B,'#d6d9e2');bv=open_shirt(B,'#232f58');m=mat('#232f58','fabric',var=.12,scale=40)
    pocket(B,bv,m,.082,-.115,flap=False)
    for s in(-1,1):strip_on(bv,s*.066,B.nk[2]-.050,s*.110,B.nk[2]-.30,.0035,.0035,mat('#3a4a7c','fabric',var=0),n=20,off=.0045,thick=.001)
    buttons(bv,B,mat('#c9ccd6','gloss',var=0),z0=-.11,z1=-.25,n=3,x=-.072,r=.0046)
    glasses(B,'#a89060',.0215,2.0,.00085,.94,kind='metal')
    # รอยเย็บมือที่ข้อมือข้างเดียว (อยู่ต่ำกว่ากรอบภาพครึ่งตัว)
    w=B.pt('joint-l-hand');stitch=mat('#c8b98a','fabric',var=0)
    for i in range(7):box(w[0]-.02+i*.007,w[1]-.04,w[2]+.04,.004,.002,.0016,stitch,.0004)
    B.cam=dict(warm='#ffbe82');return 'u_lib',(.62,.5),1
@ch2('dan')
def _(a):
    B=body('m',.22,.55,{'chin/chin-width-incr':.35,'cheek/lr-cheek-volume-incr':.3,'nose/nose-scale-horiz-incr':.15,'head/head-round':.3,'neck/neck-scale-horiz-incr':.35,'torso/measure-shoulder-dist-incr':.3},a.ex({**smile(.75),'mouth-open':0,'eye-left-slit':.15,'eye-right-slit':.15,**a.ex({})}),('#80502f','#70362e'),yaw=a.yaw+6,pitch=a.pitch-1,**a.k)
    hair(B,short(.02,.022,.012,.2,.004),'#0b0807',n=10000);cap_back(B,'#4d5a4e','#353f37');brows(B,arch=.004,thick=.0064);beard(B,'#140d0a',n=1500,ln=.0024,rad=.00024);mustache(B,'#140d0a',n=260,ln=.003,rad=.00025)
    bv=polo(B,'#b8662f','#9c5328');towel(B,bv);B.cam=dict(dist=1.55,rim='#7fb0ff',warm='#ffb070');return 'u_store',(.3,.45),-1
@ch2('phu')
def _(a):
    B=body('m',0,.45,{'chin/chin-width-incr':.95,'chin/chin-height-incr':.2,'chin/chin-bones-incr':.5,'chin/chin-prominent-incr':.25,'head/head-square':.8,'neck/neck-scale-horiz-incr':.8,'torso/measure-shoulder-dist-incr':.8,'torso/torso-vshape-incr':.5,'eyes/lr-eye-scale-incr':.1,'cheek/lr-cheek-volume-decr':.2},a.ex({'eyebrows-left-down':.2,'eyebrows-right-down':.2}),SK['mid'],yaw=a.yaw-4,pitch=a.pitch+1,**a.k)
    hair(B,short(.0,.011,.007,.2,.001),'#060505',n=15000);brows(B,arch=.001,thick=.0088,n=1100);bv=jacket(B,'#15161b','#b8bec8');whistle(B,bv)
    B.cam=dict(dist=1.55,rim='#5a86ff',warm='#ffc08a');return 'u_club',(.25,.4),-1
@ch2('keng')
def _(a):
    B=body('m',0,-.9,{'chin/chin-width-decr':.2,'chin/chin-prominent-incr':.25,'cheek/lr-cheek-volume-decr':.55,'cheek/lr-cheek-bones-incr':.4,'nose/nose-scale-vert-incr':.2,'eyes/lr-eye-scale-incr':.25},a.ex({'eyebrows-left-down':.45,'eyebrows-right-down':.45,'mouth-depression':.18}),SK['tan'],yaw=a.yaw+8,pitch=a.pitch+2,**a.k)
    hair(B,short(-.012,.070,.012,-.1,.012,messy=.28,fwd=.9),'#6e421c',n=12000,nclump=170,clump=.9,frizz=.0012);brows(B,'#1c110b',arch=.001,thick=.0052)
    football(B,'#1f7a52','#e8ece6');B.cam=dict(rim='#c06cff',warm='#ffd0a0');return 'u_room',(.3,.35),1
@ch2('tarn')
def _(a):
    B=body('f',.0,-.45,{**YF,'eyes/lr-eye-scale-incr':.55,'head/head-round':.3,'chin/chin-height-decr':.5,'mouth/mouth-scale-horiz-decr':.45,'nose/nose-scale-vert-decr':.3},a.ex({'eyebrows-left-inner-up':.3,'eyebrows-right-inner-up':.3,'eye-left-slit':.25,'eye-right-slit':.25,**a.ex({})}),('#c39276','#a65a56'),yaw=a.yaw+5,pitch=a.pitch+4,gaze=(0,-.17),**a.k)
    hair(B,bowl(.042,.015,ln=.19,side=-.090,backc=-.082),'#050407',n=18000,nclump=800,clump=.35);brows(B,arch=.002,thick=.004,inner=.002)
    big_hood(B,'#80848c','#d8d8dc')
    p=B.at((.074,.000,.042));box(*p,.030,.008,.0085,mat('#e8b43a','gloss',var=0),.003,rot=(0,-24,-14))
    B.cam=dict(dist=1.4,dz=.006,rim='#8aa0ff',warm='#ffc8a0');return 'u_dorm',(.45,.5),-1
@ch2('ajphon')
def _(a):
    B=body('m',.45,.75,{'cheek/lr-cheek-volume-incr':.5,'head/head-fat-incr':.5,'neck/neck-double-incr':.5,'nose/nose-scale-depth-incr':.2,'eyes/lr-eye-bag-incr':.5,'chin/chin-width-incr':.2},a.ex({'eyebrows-left-inner-up':.25,'eyebrows-right-inner-up':.25,**smile(.12)}),('#a87860','#8c4a46'),old=.4,yaw=a.yaw-7,pitch=a.pitch,**a.k)
    hl=((0,.094),(18,.096),(29,.092),(37,.068),(43,.030),(49,-.006),(58,-.022),(66,.004),(80,.014),(98,.006),(112,-.016),(135,-.052),(180,-.068))
    hair(B,short(.038,.070,.014,0,.003),'#1a1718',n=3600,line=hl,dz=.0001,nclump=240,clump=.4);hair(B,short(.038,.040,.012,0,.002),'#77767a',n=700,line=hl,dz=.0002,clump=.2,seed=11)
    brows(B,'#231c1a',arch=.003,thick=.0048)
    bv=shirt(B,'#9fbfe0',tie=None,btn=None,open_=.012,ccol='#b4cde8');z=B.nk[2];t=mat('#3a1c2a','fabric',var=.2,scale=60)
    strip_on(bv,.006,z-.100,.010,z-.40,.028,.056,t,off=.007);strip_on(bv,.004,z-.070,.006,z-.104,.040,.024,t,n=6,off=.012,thick=.012)
    pocket(B,bv,mat('#9fbfe0','fabric',var=.06),.086,-.130,flap=False);halfrim(B,'#4a4038')
    B.cam=dict(dist=1.6,dz=-.028,rim='#6fc0ff',warm='#ffd4a0');return 'u_office',(.55,.3),1
@ch2('nuan')
def _(a):
    B=body('f',.72,.3,{'cheek/lr-cheek-volume-decr':.1,'cheek/lr-cheek-bones-incr':.3,'nose/nose-scale-horiz-incr':.2,'eyes/lr-eye-bag-incr':.6,'head/head-round':.3},a.ex(smile(.14)),('#8a573c','#74403a'),old=.9,yaw=a.yaw+6,pitch=a.pitch+1,**a.k)
    s=tied((0,.17,-.045),vol=.01,over=1.02,up=.45);hair(B,s,'#231f20',n=11000,nclump=520,clump=.45);hair(B,s,'#a9a7a6',n=2600,nclump=130,clump=.75,seed=12)
    bun(B,(.052,.140,-.058),.034);brows(B,'#4a4240',arch=.0025,thick=.0038)
    bv=tee(B,'#5a3560',r=.064,v=.050);flowers(B,bv,('#e8b0b8','#e9e2d0','#d99a4a'),'#8a2f4a',skip=(-.150,-.058));checkcloth(B,bv,-1)
    B.cam=dict(dist=1.5,dz=-.028,rim='#7a90ff',warm='#ffb878');return 'u_canteen',(.72,.4),-1
@ch2('chom')
def _(a):
    B=body('m',.68,-.55,{'cheek/lr-cheek-volume-decr':.7,'cheek/lr-cheek-bones-incr':.6,'chin/chin-prominent-incr':.2,'nose/nose-scale-depth-incr':.3,'eyes/lr-eye-bag-incr':.6,'head/head-scale-horiz-decr':.3},a.ex({'eyebrows-left-down':.15,'eyebrows-right-down':.15}),('#805038','#6c382f'),old=1,yaw=a.yaw-8,pitch=a.pitch+1,**a.k)
    hair(B,short(.02,.022,.012,0,.003),'#8d8b88',n=8000);brimhat(B,'#6e6a44','#3f3a26');brows(B,'#6a6560',arch=.002,thick=.006);mustache(B,'#b4b2ae',n=1400,w=.031,th=.011,ln=.012)
    bv=shirt(B,'#8c8455',btn='#4a4430',open_=.018,ccol='#968e5e');m=mat('#8c8455','fabric',var=.06,scale=9)
    for q in(-1,1):pocket(B,bv,m,q*.078,-.125)
    for q in(-1,1):strip_on(bv,q*.060,B.nk[2]-.006,q*.135,B.nk[2]-.030,.022,.022,mat('#5c5636','fabric',var=.08),n=12,off=.008)
    B.cam=dict(dist=1.62,dz=.012,rim='#8ab4ff',warm='#ffaa66');return 'u_guard',(.72,.4),-1
@ch2('ploy')
def _(a):
    B=body('f',.02,.0,{**YF,'eyes/lr-eye-bag-incr':1.0,'eyes/lr-eye-scale-incr':.3,'head/head-oval':.6,'nose/nose-scale-vert-incr':.2,'mouth/mouth-scale-horiz-incr':.15},a.ex({'eyebrows-left-inner-up':.35,'eyebrows-right-inner-up':.35,'eye-left-slit':.22,'eye-right-slit':.22,**a.ex({})}),SK['mid'],yaw=a.yaw-7,pitch=a.pitch+2,**a.k)
    hair(B,tied((0,.155,.040),vol=.008,over=1.05,up=.3),'#140c0a',n=15000,nclump=600);tail(B,1,(.012,.160,.038),ln=.24,fwd=.6)
    ball(*B.at((.022,.158,.048)),.02,mat('#2f8a80','fabric',var=0));brows(B,arch=.002,thick=.0044)
    bv=shirt(B,'#8fc49a',btn='#e8f0e4',open_=.014,ccol='#a6d6ae');pocket(B,bv,mat('#8fc49a','fabric',var=.06),-.080,-.125,flap=False);armband(B,bv,1,'#f0ead8','#1f5a44')
    B.cam=dict(dist=1.66,dz=-.036,rim='#60d0c0',warm='#ffcaa0');return 'u_exam',(.72,.5),1
@ch2('tonkla')
def _(a):
    B=body('m',0,-.7,{'eyes/lr-eye-scale-incr':.6,'chin/chin-width-decr':.15,'chin/chin-height-decr':.3,'nose/nose-scale-vert-decr':.2,'head/head-round':.2,'mouth/mouth-scale-horiz-incr':.3,'neck/neck-scale-horiz-decr':.3},a.ex({**smile(.5),'eyebrows-left-up':.3,'eyebrows-right-up':.3}),SK['mid'],yaw=a.yaw+4,pitch=a.pitch-2,**a.k)
    hair(B,short(.0,.018,.012,.1,.002,messy=.5),'#0b0807',n=13000,nclump=500,clump=.35,frizz=.002);brows(B,arch=.004,thick=.0052)
    bv=tee(B,'#e4e6ea',r=.064,v=.050);numtag(B,bv,.0,-.082)
    B.cam=dict(dist=1.56,dz=-.028,rim='#8ad0ff',warm='#ffe0b0');return 'u_dorm_d',(.3,.35),1
if __name__=='__main__':
    K=[x for x in sys.argv[1:] if x in K2];an='a' in sys.argv
    if 'c' not in sys.argv:
        for k in K:
            for i in range(8 if an else 1):chars.render(k,i,1.5 if an else 1.25).save(f'{OUT}/{k}.png')
            json.dump(chars.BG[k],open(f'{OUT}/_{k}.json','w'))
    else:
        for k in K:
            bg,at=json.load(open(f'{OUT}/_{k}.json'));st=Image.new('RGB',(N*8,N))
            for i in range(8):st.paste(chars.comp(f'{OUT}/_p_{k}_{i}.png',bg,at),(N*i,0))
            q=st.quantize(160,Image.MEDIANCUT,dither=Image.Dither.NONE);q.save(f'{OUT}/{k}_a.png',optimize=True);q.crop((0,0,N,N)).save(f'{OUT}/{k}.png',optimize=True)
