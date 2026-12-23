# ตัวละครซีซั่น 2 ทั้ง 14 คน · python chars.py <id ...> ดูตัวอย่าง · a = เรนเดอร์ 8 เฟรม แล้ว c = ซ้อนฉากหลังรวมเป็นแถบ (นิ่ง หายใจเข้า ตาหรี่ หลับตา เหลือบ เหลือบ+หายใจ อ้าปากน้อย อ้าปาก)
# ท่าทางขยับเหมือนกันทุกคนโดยตั้งใจ ห้ามใช้สีหน้าหรือจังหวะใบ้ว่าใครปิดบังอะไร
import sys,plib;from plib import *;from blib import scene,tube,cyl
from PIL import ImageFilter,ImageChops
cl=lambda v,a,b:np.clip((v-a)/(b-a),0,1)
mixd=lambda a,b,t:a*(1-t[:,None])+b*t[:,None]
def V3(x,y,z,n):return np.stack([np.broadcast_to(np.asarray(v,float),(n,)) for v in(x,y,z)],1)
# ---------- ทรงผม ----------
def short(part=.024,top=.06,side=.016,fr=.5,vol=.016,edge=.056,messy=0,fwd=0):
    def f(q,az,rng):
        x,y,z=q.T;n=len(x);s=np.where(x>part,1,-1);t=cl(z,edge-.008,edge+.022);W=cl(np.abs(x),.025,.058);F=cl(-y,-.03,.03);nz=rng.normal(0,messy,(n,3)) if messy else 0
        d=mixd(V3(s*.05,.35,-1,n),V3(s*.9*(1-fwd)*(1-.75*W),(.5+.4*F)*(1-2*fwd*(y<.05)),(.05+fr*F*(1-fwd))*(1-W)-.6*W,n),t)+nz
        return dict(dir=d,len=side+(top-side)*t,lift=.1+.24*t+.2*fr*F*t,stiff=.4,grav=.15+.85*t,thick=.0035+vol*t*(1-.45*cl(np.abs(x),.03,.07)))
    return f
def back(top=.09,vol=.012):
    def f(q,az,rng):
        x,y,z=q.T;n=len(x);t=cl(z,.03,.06);return dict(dir=mixd(V3(np.sign(x)*.05,.8,-.7,n),V3(x*4,1,.25,n),t),len=.03+(top-.03)*t,lift=.12+.22*t,stiff=.35,grav=.1+.35*t,thick=.004+vol*t)
    return f
def bowl(cut=.034,vol=.012,ln=.13,side=-.005,backc=-.06):
    def f(q,az,rng):
        x,y,z=q.T;n=len(x);c=np.interp(az,[0,40,62,90,180],[cut,cut-.002,cut-.02,side+.004,backc])+rng.normal(0,.0022,n);r=np.hypot(x,y-.075)+1e-6
        return dict(dir=V3(x/r,(y-.075)/r,-.15,n),dir2=V3(x*1.5,0,-1,n),fall=.35,len=ln,lift=.2,stiff=.4,grav=1.4,thick=.004+vol,cut=c)
    return f
def long(part=0,cut=-.2,bang=None,vol=.016,ln=.36,bw=31,out=.35):
    def f(q,az,rng):
        x,y,z=q.T;n=len(x);s=np.where(x>part,1,-1);b=(bang is not None)&(az<bw)&(y<.055) if bang is not None else np.zeros(n,bool);fr=cl(-y,-.06,.0);d=V3(s*.9,.35+1.1*fr,-.1+.35*fr,n);d[b]=np.stack([x[b]*4,-1+0*x[b],-.2+0*x[b]],1)
        c=np.where(b,(bang if bang is not None else 0)+rng.normal(0,.0025,n),cut+rng.normal(0,.007,n));d2=V3(s*out*.3,.25+.5*fr,-1,n);d2[b]=[0,-.1,-1]
        return dict(dir=d,dir2=d2,len=np.where(b,.12,ln),lift=.2,stiff=.4,fall=.35,grav=1.5,thick=.005+vol,cut=c)
    return f
def tied(T=(0,.17,.03),ln=.16,vol=.007,bang=None,bw=30,over=1.25,up=.35):
    def f(q,az,rng):
        x,y,z=q.T;n=len(x);d=np.array(T)-q;L=np.linalg.norm(d,axis=1);d=d/L[:,None]+V3(0,0,up*(z>.05),n);S=dict(dir=d,dir2=d,len=np.minimum(ln,L*over),lift=.12,stiff=.45,grav=0,thick=.003+vol,cut=np.full(n,-9.))
        if bang is not None:
            b=(az<bw)&(y<.03)&(rng.random(n)<.6);d[b]=np.stack([np.sign(x[b])*1.2,-.8+0*x[b],-.2+0*x[b]],1);S['dir2']=d.copy();S['dir2'][b]=np.stack([np.sign(x[b])*.5,.1+0*x[b],-1+0*x[b]],1);S['len'][b]=.12;S['grav']=np.where(b,1.2,0);S['cut'][b]=bang+rng.normal(0,.008,b.sum());S['lift']=np.where(b,.35,.12)
        return S
    return f
def bun(B,c=(0,.185,.05),r=.034):
    rng=np.random.default_rng(3);n=2600;c=B.at(c);u=rng.normal(size=(n,3));u/=np.linalg.norm(u,axis=1)[:,None];ax=B.dirv((.2,.9,.4));ax/=np.linalg.norm(ax);t=np.cross(ax,u);t/=np.linalg.norm(t,axis=1)[:,None]+1e-9
    strands(np.stack([c+(u*math.cos(a)+t*math.sin(a))*r*rng.uniform(.93,1.05,(n,1)) for a in np.linspace(0,1.5,9)],1),.0008,B.hm)
    from blib import ball;ball(*c,r*.93,mat('#0a0809','fabric',var=0))
def tail(B,side=1,c=(0,.17,.0),ln=.26,fwd=1):
    rng=np.random.default_rng(5);n=1800;p=B.at(c);u=rng.normal(0,1,(n,2));X=[]
    for t in np.linspace(0,1,16):
        g=np.array([side*(.085*math.sin(min(1,t*1.6)*1.57)),-.235*fwd*math.sin(min(1,t*1.5)*1.57),-ln*t-.01]);w=.011*(1.15-.75*t)*(1+.3*math.sin(t*9));X.append(p+g+np.stack([u[:,0]*w,u[:,1]*w,u[:,0]*w*.3],1))
    strands(np.stack(X,1),.0007,B.hm)
# ---------- เครื่องแต่งกาย ----------
WH='#c4ccdc'
def shirt(B,col=WH,tie=None,btn='#9aa2b4',open_=0,off=.009,collar_=True,kind='fabric',ccol=None,**k):
    w=mat(col,kind,var=.06,scale=9);sh=shell(B,w,off=off,neck=neckline(v=.056+open_*1.6,low=collar_),seed=k.get('seed',1));z=B.nk[2]
    bv=bvh_of(sh);B.bv=bv
    if collar_:collar(B,mat(ccol or col,kind,var=.06,scale=9),gap=8+open_*320,bv=bv)
    if tie:
        t=mat(tie,'fabric',var=.12,scale=30);strip_on(bv,0,z-.066,0,z-.4,.026,.06,t,off=.006);strip_on(bv,0,z-.044,0,z-.076,.036,.022,t,n=5,off=.012,thick=.012)
    elif btn:
        strip_on(bv,0,z-.078-open_,0,z-.4,.026,.026,w,off=.0025,thick=.002);buttons(bv,B,mat(btn,'gloss',var=0),z0=-.1-open_)
    return bv
def lanyard(B,bv,col='#2f6fa8',card='#e8ecf2',ph='#3a78a8'):
    z=B.nk[2];m=mat(col,'fabric',var=.05)
    for s in(-1,1):strip_on(bv,s*.066,z-.02,0,z-.235,.011,.011,m,n=16,off=.008,thick=.0015)
    p=front(bv,0,z-.27,.010)
    if p is not None:
        from blib import box;box(p[0],p[1],p[2]-.035,.056,.003,.075,mat(card,'gloss',var=0),.002);box(p[0]-.012,p[1]-.002,p[2]+.002,.022,.002,.028,mat(ph,'gloss',var=.2),0)
        for q in(0,.010,.020):box(p[0]+.012,p[1]-.002,p[2]+.024-q,.018,.002,.003,mat('#8a94a4','gloss',var=0),0)
def cardigan(B,col,gap=.03,flare=.24,v=.07):
    m=mat(col,'fabric',var=.18,scale=70);z=B.nk[2]
    sh=shell(B,m,off=.019,neck=lambda x,y,q:q<.05 and not(math.hypot(x,y-.004)<.078 and q>-.05) and not(y<.02 and abs(x)<gap+max(0,(q+.24))*flare),seed=4,relax=30,folds=.008,thick=.006);bv=bvh_of(sh)
    for s in(-1,1):
        L=[front(bv,s*(gap+max(0,(q+.24))*flare+.007),z+q,.005) for q in np.linspace(-.03,-.42,26)];tube([tuple(p) for p in L if p is not None],.0058,mat(col,'fabric',var=.1,scale=90))
def hood(B,col,cord='#e8e2d2'):
    m=mat(col,'fabric',var=.12,scale=30);sh=shell(B,m,off=.017,neck=neckline(r=.074,v=.055,w=.5),seed=2,relax=32,folds=.010,thick=.006);z=B.nk[2];R=[]
    for u in np.linspace(0,1,9):
        a_=u*math.pi*1.25-.35;r=.028;row=[]
        for a in np.radians(np.linspace(20,340,41)):
            f=(1+math.cos(a))/2;k=1+(1-f)*1.1;d=np.array([math.sin(a),-math.cos(a),0]);row.append(np.array([0,B.nk[1]+.006,z-.052*f**1.3+.018*(1-f)])+d*(.082+r*k*math.cos(a_)*.8)+np.array([0,0,1])*(r*k*math.sin(a_)))
        R.append(row)
    grid(R,m,.006);bv=B.bv=bvh_of(sh)
    for s in(-1,1):
        P=[front(bv,s*(.030+.004*math.sin(q*30)),z-.075-q,.006) for q in np.linspace(0,.13,9)];tube([tuple(p) for p in P if p is not None],.0024,mat(cord,'fabric',var=0))
def tee(B,col,pr=None,r=.070,v=.052):
    m=mat(col,'fabric',var=.15,scale=12);sh=shell(B,m,off=.008,neck=neckline(r=r,v=v,w=1.1),seed=5,folds=.007);bv=B.bv=bvh_of(sh);z=B.nk[2];L=[]
    for a in np.linspace(0,2*math.pi,60,endpoint=False):
        f=(1+math.cos(a))/2;d=Vector((math.sin(a),-math.cos(a),0));zz=z-.056*f**1.1+.014*(1-f);h=bv.ray_cast(Vector((0,B.nk[1]+.004,zz+.25))+d*(.072+.004*f),Vector((0,0,-1)),.5);L.append((d.x*(.072+.004*f),B.nk[1]+.004+d.y*(.072+.004*f),(h[0].z if h[0] else zz)+.002))
    Z=np.array([p[2] for p in L]);
    for _ in range(4):Z=(Z+np.roll(Z,1)+np.roll(Z,-1))/3
    tube([(p[0],p[1],q) for p,q in zip(L,Z)],.0052,m,True);return bv
def apron(B,bv,col='#8e2f3a',dots='#f0d9a0'):
    z=B.nk[2];m=mat(col,'fabric',var=.1,scale=14);R=[]
    for t in np.linspace(0,1,14):
        w=.080+.03*max(0,t-.35);row=[front(bv,x,z-.092-.25*t,.009) for x in np.linspace(-w,w,18)];R.append(row) if all(p is not None for p in row) else None
    grid(R,m,.004)
    for s in(-1,1):strip_on(bv,s*.052,z-.012,s*.072,z-.098,.018,.018,m,n=12,off=.008)
    r=random.Random(3);from blib import ball
    for i in range(34):
        x=r.uniform(-.075,.075);p=front(bv,x,z-r.uniform(.108,.33),.013)
        if p is None:continue
        for a in range(5):ball(p[0]+.0058*math.cos(a*1.257+i),p[1],p[2]+.0058*math.sin(a*1.257+i),.0042,mat(dots,'fabric',var=0),(1,.3,1))
        ball(p[0],p[1]-.001,p[2],.0033,mat('#d98a2a','fabric',var=0),(1,.4,1))
def boards(B,bv,col,stars=0,star='#e8c25a'):
    # บ่าเครื่องแบบ
    from blib import ball;z=B.nk[2]
    for s in(-1,1):
        R=[[],[],[]]
        for x in np.linspace(.082,.150,9):
            for j,y in enumerate((-.027,.0,.027)):
                h=bv.ray_cast(Vector((s*x,B.nk[1]+y+.004,z+.3)),Vector((0,0,-1)),1);R[j].append(np.array(h[0])+[0,0,.006] if h[0] else np.array([s*x,y,z-.03]))
        grid(R,mat(col,'fabric',var=.05),.004)
        for i in range(stars):p=(R[1][2+i*2]+R[0][2+i*2])/2;ball(*(p+[0,0,.005]),.0058,mat(star,'metal',rough=.25,var=0),(1,1,.5))
def pocket(B,bv,m,x,z,w=.06,h=.064,flap=True):
    q=B.nk[2]+z;grid([[front(bv,x+a,q-b,.0045) for a in np.linspace(-w/2,w/2,8)] for b in np.linspace(0,h,8)],m,.002)
    if flap:grid([[front(bv,x+a,q+.004-b-(.007*(1-abs(a)/(w/2)) if b>0 else 0),.008) for a in np.linspace(-w/2-.002,w/2+.002,9)] for b in(0,.01,.019)],m,.0025)
def badge(B,bv,x,z,w,h,col,kind='gloss'):
    from blib import box;p=front(bv,x,B.nk[2]+z,.008)
    if p is not None:box(p[0],p[1],p[2]-h/2,w,.004,h,mat(col,kind,rough=.3,var=.05),.002)
def cap(B,col,peak='#0c0f16',b='#c8ccd4'):
    m=mat(col,'fabric',var=.1,scale=20);R=[]
    H=[(.062,.099,0),(.080,.100,0),(.090,.106,0),(.100,.122,.004),(.112,.128,.006),(.121,.112,.006),(.126,.07,.004),(.128,.012,0)]
    for z,r,f in H:R.append([B.at((math.sin(a)*r*.82,.085-math.cos(a)*r*1.02,z+.014*(1+math.cos(a))/2*(z>.085)-.004-.018*(1-math.cos(a))/2)) for a in np.linspace(0,2*math.pi,48,endpoint=False)])
    grid(R,m,.003,cyc=True);k=mat(peak,'gloss',rough=.25,var=0)
    grid([[B.at((math.sin(a)*(.099+e)*.83,.085-math.cos(a)*(.1+e)*1.03,.058-e*.55-.010*math.sin(a)**2)) for a in np.linspace(-1.05,1.05,24)] for e in(0,.018,.036,.046)],k,.003)
    tube([tuple(B.at((math.sin(a)*.1005*.83,.085-math.cos(a)*.1015*1.03,.066-.010*math.sin(a)**2))) for a in np.linspace(-1.3,1.3,20)],.0028,mat(b,'metal',var=0));from blib import ball
    ball(*B.at((0,-.027,.092)),.0125,mat('#c9a24a','metal',rough=.3,var=0),(1,.35,1.15))
def wash(B,pts,ln,col,**k):facial(B,[p[:2] for p in pts],[p[2:] for p in pts],ln,col,**k)
def mustache(B,col,n=700,w=.026,th=.007,z=-.0555,ln=.008,**k):
    r=np.random.default_rng(7);t=r.uniform(-1,1,n);u=r.uniform(-.5,.5,n);wash(B,[(a*w,z+b*th*(1-.5*abs(a))-.006*a*a,(1 if a>0 else -1)*.9,-.7) for a,b in zip(t,u)],ln,col,seed=9,**k)
def beard(B,col,n=2600,ln=.006,**k):
    r=np.random.default_rng(8);P=[]
    while len(P)<n:
        x=r.uniform(-.066,.066);z=r.uniform(-.118,-.03);e=abs(x);
        if z<-.098+e*.1 and e<.045 or (e>.050 and z<-.028-(.066-e)*.9) or (e>.026 and z<-.074-(.05-e)*.2) :P.append((x,z,x*4,-1))
    wash(B,P,ln,col,**k)
# ---------- รายชื่อ ----------
SK=dict(light=('#c08c6e','#a4574f'),mid=('#a9765a','#8f4a43'),tan=('#8f5f45','#7a4038'),dark=('#7a4d38','#6a3831'))
BK='#070608'
f_=lambda **k:{a.replace('__','/').replace('_','-'):b for a,b in k.items()}
YF={'eyes/lr-eye-scale-incr':.45,'chin/chin-width-decr':.35,'nose/nose-scale-horiz-decr':.35,'chin/chin-jaw-drop-decr':.25}
def smile(a):return {'mouth-corner-puller':a}
C={}
def ch(k):
    def d(f):C[k]=f;return f
    return d
@ch('pun')
def _(a):
    B=body('m',0,-.2,{'eyes/lr-eye-scale-incr':.3,'chin/chin-jaw-drop-decr':.2,'nose/nose-scale-horiz-decr':.4,'chin/chin-width-incr':.2,'cheek/lr-cheek-volume-decr':.35},a.ex(smile(.32)),SK['light'],yaw=a.yaw+7,pitch=a.pitch-1,**a.k);hair(B,short(.030,.074,.016,1.0,.017),BK,n=12000);brows(B,arch=.004,thick=.0068);bv=shirt(B,tie='#1b2140');badge(B,bv,.072,-.118,.014,.014,'#d9b24a','metal');return 'u_club',(.62,.45),1
@ch('pat')
def _(a):
    B=body('f',.0,0,{**YF,'eyes/lr-eye-bag-incr':.7},a.ex({'eyebrows-left-inner-up':.5,'eyebrows-right-inner-up':.5,'mouth-depression':.25}),SK['mid'],yaw=a.yaw-6,pitch=a.pitch+2,**a.k);hair(B,tied((0,.17,-.02),bang=-.02),BK,n=13000,nclump=600);tail(B,-1,(0,.16,-.03));brows(B,arch=.0025,thick=.0044,inner=.004);bv=shirt(B);lanyard(B,bv);return 'u_dorm',(.25,.6),-1
@ch('gan')
def _(a):
    B=body('m',0,-.45,{'eyes/lr-eye-scale-incr':.35,'cheek/lr-cheek-volume-decr':.3},a.ex(smile(.22)),SK['mid'],yaw=a.yaw-5,pitch=a.pitch+1,**a.k);hair(B,short(-.02,.052,.015,.05,.012,fwd=.55),BK,n=12000);brows(B,thick=.005);glasses(B,'#8a929c',.0205,2.2,.0008,kind='metal');shirt(B);return 'u_tutor',(.4,.4),1
@ch('ohm')
def _(a):
    B=body('m',0,-.35,{'cheek/lr-cheek-bones-incr':.5,'chin/chin-prominent-incr':.3},a.ex({'eyebrows-left-down':.35,'eyebrows-right-down':.35}),SK['tan'],yaw=a.yaw+10,pitch=a.pitch+3,**a.k);hair(B,long(.012,-.135,vol=.022,ln=.27,out=1.1),BK,n=14000,curl=.006,nclump=340,clump=.7,frizz=.003);brows(B,arch=.0015,thick=.0066);mustache(B,'#0d0908',n=300,ln=.0055,rad=.00028);tee(B,'#2a2c33');return 'u_room',(.78,.5),1
@ch('fasai')
def _(a):
    B=body('f',.05,-.25,{**YF,'eyes/lr-eye-bag-incr':.6},a.ex({'eyebrows-left-inner-up':.7,'eyebrows-right-inner-up':.7,'eye-left-slit':.2,'eye-right-slit':.2}),('#c59478','#a8605a'),yaw=a.yaw+5,pitch=a.pitch+4,**a.k);hair(B,tied((0,.16,.075),vol=.004,over=.98,up=.1),BK,n=13000,nclump=600);bun(B,(0,.150,.098),.034);brows(B,arch=.002,thick=.0042,inner=.004);shirt(B,'#8fb0d0',ccol='#d6dfea');return 'u_dorm',(.7,.6),1
@ch('nine')
def _(a):
    B=body('m',0,-.85,{'eyes/lr-eye-scale-incr':.6,'chin/chin-width-decr':.4,'neck/neck-scale-horiz-decr':.5},a.ex({'eyebrows-left-inner-up':.7,'eyebrows-right-inner-up':.7}),SK['light'],yaw=a.yaw-12,pitch=a.pitch+3,gaze=(a.k.pop('gx',0)+.25,0),**a.k);hair(B,bowl(.026,.014),BK,n=13000,nclump=520);brows(B,thick=.0045,inner=.004);glasses(B,'#101114',.0235,3.2,.0021,.8);shirt(B,off=.016);return 'u_lib',(.3,.45),-1
@ch('krit')
def _(a):
    B=body('m',.12,.25,{'chin/chin-width-incr':.4,'eyes/lr-eye-scale-decr':.1},a.ex({'mouth-corner-puller':.55,'eyebrows-left-extern-up':.5}),SK['tan'],yaw=a.yaw+9,pitch=a.pitch-2,**a.k);hair(B,back(.1,.014),BK,n=12000,clump=.7);brows(B,arch=.004,thick=.007);mustache(B,'#0c0807',n=700,ln=.006);beard(B,'#0c0807',ln=.0055);shirt(B,'#8f4a34',btn='#f0e2c0',open_=.03,ccol='#a85f42');return 'u_tutor',(.7,.4),1
@ch('ajwan')
def _(a):
    B=body('f',.38,.1,{'cheek/lr-cheek-volume-decr':.3},a.ex({'eyebrows-left-down':.4,'eyebrows-right-down':.4,'mouth-compression':.3}),('#b98a70','#9a4a4c'),old=.5,yaw=a.yaw-7,pitch=a.pitch,**a.k);hair(B,long(-.02,-.088,vol=.02,ln=.2,out=.8),'#2a2628',n=14000,nclump=500);brows(B,'#2a2220',arch=.003,thick=.0042);bv=shirt(B,'#7a5a86',btn='#d8c8e0',open_=.012,kind='fabric')
    for s in(-1,1):tube([tuple(p) for p in(front(bv,s*(.07-.03*t*t),B.nk[2]-.02-.2*t,.008) for t in np.linspace(0,1,12)) if p is not None],.0014,mat('#d9b24a','metal',var=0))
    glasses(B,'#7a2a34',.0205,2.6,.0013,.74,z=-.006);return 'u_exam',(.45,.4),-1
@ch('mild')
def _(a):
    B=body('f',-.0,-.1,{**YF,'eyes/lr-eye-scale-incr':.75,'cheek/lr-cheek-volume-incr':.5,'head/head-round':.4},a.ex({**smile(.5),'eyebrows-left-up':.3,'eyebrows-right-up':.3}),SK['light'],yaw=a.yaw-9,pitch=a.pitch-1,roll=4,**a.k);hair(B,long(0,-.078,bang=.022,vol=.018,ln=.21),BK,n=15000,nclump=560);brows(B,thick=.0042);hood(B,'#d9a531')
    from blib import box
    for i in range(2):p=B.at((-.071,.012+i*.002,.036-i*.012));o=box(*p,.026,.005,.0055,mat('#e2574a' if i==0 else '#4ab0a0','gloss',var=0),.002,rot=(0,28,12))
    return 'u_canteen',(.6,.5),1
@ch('lungpan')
def _(a):
    B=body('m',.62,.1,{'cheek/lr-cheek-volume-decr':.2},a.ex(smile(.15)),SK['dark'],old=1,yaw=a.yaw+6,pitch=a.pitch,**a.k);hair(B,short(.02,.02,.014,0,.003),'#8a8a8c',n=8000);cap(B,'#1b2746');brows(B,'#77777a',arch=.002,thick=.007);mustache(B,'#a0a0a2',n=1100,w=.028,th=.010,ln=.010);bv=shirt(B,'#2c3f6e',btn='#c8ccd4');m=mat('#2c3f6e','fabric',var=.06,scale=9)
    for s in(-1,1):pocket(B,bv,m,s*.078,-.138)
    boards(B,bv,'#141c34');badge(B,bv,-.078,-.116,.046,.012,'#d8dce4');return 'u_guard',(.4,.35),1
@ch('pamaew')
def _(a):
    B=body('f',.42,.75,{'cheek/lr-cheek-volume-incr':.6,'head/head-fat-incr':.4},a.ex(smile(.5)),SK['tan'],old=.5,yaw=a.yaw-5,pitch=a.pitch-1,**a.k);hair(B,long(0,-.055,vol=.03,ln=.13,out=1.4),'#120c0b',n=14000,curl=.011,nclump=300,clump=.85,frizz=.003);brows(B,arch=.005,thick=.0036);bv=tee(B,'#d8c9a6');apron(B,bv);return 'u_canteen',(.3,.45),1
@ch('im')
def _(a):
    B=body('f',.25,-.1,{'eyes/lr-eye-bag-incr':.4,'chin/chin-width-incr':.2,'eyes/lr-eye-scale-incr':.2},a.ex({'eyebrows-left-down':.3,'eyebrows-right-down':.3}),SK['mid'],old=.2,yaw=a.yaw+8,pitch=a.pitch+1,**a.k);hair(B,long(.026,-.045,vol=.016,ln=.17,out=.5),BK,n=14000,nclump=520);brows(B,arch=.0035,thick=.005);bv=shirt(B,'#8a7448',btn='#c9a24a');m=mat('#8a7448','fabric',var=.06,scale=9)
    for s in(-1,1):pocket(B,bv,m,s*.078,-.140)
    boards(B,bv,'#3a2f1e',3);badge(B,bv,-.078,-.120,.05,.012,'#1c1a18');badge(B,bv,.078,-.114,.02,.018,'#c9a24a','metal');return 'u_office',(.3,.4),1
@ch('tham')
def _(a):
    B=body('m',.1,.0,{'cheek/lr-cheek-volume-incr':.2,'eyes/lr-eye-scale-incr':.2},a.ex(smile(.42)),SK['light'],yaw=a.yaw-6,pitch=a.pitch,**a.k);hair(B,short(-.03,.06,.016,.3,.013,fwd=.25),BK,n=12000);brows(B,arch=.003,thick=.0056);glasses(B,'#4a3524',.0215,2.0,.0014,.94);bv=shirt(B);cardigan(B,'#b89a74');lanyard(B,bv,'#4a6a4a');return 'u_office',(.7,.45),1
@ch('jum')
def _(a):
    B=body('f',.33,.35,{'chin/chin-width-incr':.25,'cheek/lr-cheek-volume-incr':.2},a.ex({'eyebrows-right-up':.8,'eyebrows-right-extern-up':.5,'mouth-compression':.2}),SK['mid'],old=.35,yaw=a.yaw+6,pitch=a.pitch-1,**a.k);hair(B,long(.02,-.035,bang=.034,vol=.02,ln=.15,out=.7,bw=30),'#2e1710',n=14000,nclump=460);brows(B,'#22120c',arch=.005,thick=.0046);glasses(B,'#8a2a3a',.025,2.5,.0019,.86);shirt(B,'#24424a',btn='#c8d0d4',open_=.01);return 'u_office',(.5,.35),-1
class A:pass
def pose_(i=0,mv=1):
    a=A();a.yaw=a.pitch=0;a.k={};E={}
    if i in(1,5):a.k['breath']=1;a.pitch=-.8
    if i in(2,3):q=.5 if i==2 else 1;E={'eye-left-closure':q,'eye-right-closure':q}
    if i in(4,5):a.yaw=-3.5;a.pitch+=.8;a.k['gx']=-.22
    if i in(6,7):E={'mouth-open':.16 if i==6 else .36};a.pitch-=.6*(i-5)
    a.ex=lambda e:{**e,**E};a.gx=a.k.pop('gx',0);return a
_b=body
def body(*x,gaze=(0,0),**k):return _b(*x,gaze=(gaze[0]+GX,gaze[1]),**k)
def comp(f,bgn,at,size=N):
    im=Image.open(f).convert('RGBA');q=im.width;im=im.crop((int(q*.1),int(q*.015),int(q*.1)+int(q*.8),int(q*.015)+int(q*.8))).resize((size,size),Image.LANCZOS);p=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../bg',bgn+'.png');p=p if os.path.exists(p) else f'{OUT}/{bgn}.png'
    if os.path.exists(p):
        b=Image.open(p).convert('RGB');w=int(b.height*.72);x=int((b.width-w)*at[0]);y=int((b.height-w)*at[1]);b=b.crop((x,y,x+w,y+w)).resize((size,size),Image.LANCZOS).filter(ImageFilter.GaussianBlur(size/110));b=ImageEnhance.Brightness(b).enhance(.62)
    else:b=Image.new('RGB',(size,size),'#1a2140')
    a=im.getchannel('A');e=ImageChops.subtract(a.filter(ImageFilter.MaxFilter(3)),a);b.paste('#0a0c16',(0,0),e.point(lambda v:int(v*.75)));b.paste(im.convert('RGB'),(0,0),a);b=ImageEnhance.Contrast(ImageEnhance.Color(b).enhance(1.12)).enhance(1.06);return ImageEnhance.Sharpness(b).enhance(1.7)
def render(k,i=0,ss=1.5):
    global GX
    if not i:plib._SC.clear()
    scene(sky=('#1b2348','#3a3f6a',.4));a=pose_(i);GX=a.gx;b=C[k](a);bg,at,flip=b
    studio(_last(),flip=flip);BG[k]=(bg,at);return comp(shoot(f'p_{k}_{i}',ss=ss),bg,at)
BG={}
_L=[]
def _wrap(f):
    def g(*x,**k):B=f(*x,**k);_L.append(B);return B
    return g
body=_wrap(body);_last=lambda:_L[-1]
if __name__=='__main__':
    K=[x for x in sys.argv[1:] if x in C];an='a' in sys.argv
    if 'c' not in sys.argv:
        for k in K:
            for i in range(8 if an else 1):render(k,i,1.5 if an else 1.25).save(f'{OUT}/{k}.png')
            json.dump(BG[k],open(f'{OUT}/_{k}.json','w'))
    else:
        for k in K:
            bg,at=json.load(open(f'{OUT}/_{k}.json'));st=Image.new('RGB',(N*8,N))
            for i in range(8):st.paste(comp(f'{OUT}/_p_{k}_{i}.png',bg,at),(N*i,0))
            q=st.quantize(160,Image.MEDIANCUT,dither=Image.Dither.NONE);q.save(f'{OUT}/{k}_a.png',optimize=True);q.crop((0,0,N,N)).save(f'{OUT}/{k}.png',optimize=True)
