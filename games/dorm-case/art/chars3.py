# ตัวละครซีซั่น 2 ตอนที่ 3 เก้าคน · ใช้แบบเดียวกับ chars2.py: python chars3.py <id ...> ตัวอย่าง · a = 8 เฟรม · c = ซ้อนฉากหลังรวมเป็นแถบ
# เฟรม ท่า และจังหวะมาจาก chars.py ทั้งหมด ทุกคนขยับเหมือนกัน
import sys,json,math,random,os
import numpy as np
import bpy
import chars,plib
from chars import *
import chars2
from chars2 import polo,open_shirt,big_hood,halfrim,flowers,stitches
from blib import box,ball,tube,cyl,ring,mat
from PIL import Image
K3=[]
def ch3(k):
    def d(f):chars.C[k]=f;K3.append(k);return f
    return d
# กล้อง/แสงรายคนมาจาก B.cam (chars2 ต่อไว้แล้ว) · จำกัดเธรดตาม THREADS
_s=chars.studio
def _studio(B,**k):
    _s(B,**k);r=bpy.context.scene.render;r.threads_mode='FIXED';r.threads=int(os.environ.get('THREADS','2'))
chars.studio=_studio
# ---------- ใบหน้า ----------
def creases(B,col,k=1.0,brow=True):
    # ริ้วรอย: หน้าผาก ตีนกา ร่องแก้ม เป็นเส้นบางแนบผิว
    r=np.random.default_rng(21);P=[];D=[]
    def line(a,b,n):
        a,b=np.array(a),np.array(b);d=(b-a)/np.linalg.norm(b-a)
        for t in np.linspace(0,1,n):P.append(tuple(a+(b-a)*t+r.normal(0,.00018,2)));D.append(tuple(d))
    if brow:
        for z,w in((.036,.034),(.046,.028)):line((-w,z),(-.004,z+.0025),16);line((.004,z+.0025),(w,z),16)
    for s in(-1,1):
        for dz,e in((.003,.006),(-.004,-.001),(-.010,-.009)):line((s*.050,dz-.002),(s*.060,e-.002),6)
        line((s*.019,-.040),(s*.030,-.052),9);line((s*.030,-.052),(s*.033,-.068),9)
    X=[]
    for (x,z),(dx,dz) in zip(P,D):
        L=[]
        for t in(-.5,-.25,0,.25,.5):
            h=B.bvh.ray_cast(Vector(B.at((x+dx*t*.0042,-.12,z+dz*t*.0042))),Vector(B.dirv((0,1,0))),.3)
            if h[0] is not None:L.append(np.array(h[0])+np.array(h[1])*.00012)
        if len(L)==5:X.append(L)
    strands(np.array(X),.00030*k,mat(col,'fabric',var=0),taper=.5)
def crook(amt):
    # ยิ้มมุมปากข้างเดียวสูงกว่าเล็กน้อย: ใช้เป้ายิ้มเฉพาะครึ่งหน้า
    i,d=plib._tg(plib.UN+'mouth-corner-puller');V=plib._obj()[0];w=np.clip(V[i,0]/.25+.5,0,1);plib._c[plib.UN+'crook']=(i,d*w[:,None]);return {'crook':amt}
def earrings(B,col='#d9b45a'):
    m=mat(col,'metal',rough=.25,var=0)
    for s in'lr':
        i,d=plib._tg(f'ears/{s}-ear-scale-incr');n=np.linalg.norm(d,axis=1);P=B.P[i[n>.3*n.max()]];L=B.loc(P);j=L[:,2].argmin();p=P[j]+B.dirv((math.copysign(.003,L[j,0]),-.004,.003));ball(*p,.0046,m)
def wisps(B,pts,col):
    # ปอยผมหลุด: (จุดเริ่ม, จุดกลาง, จุดปลาย) ในกรอบหัว
    r=np.random.default_rng(17);X=[]
    for a,b,c in pts:
        for _ in range(26):
            a_,b_,c_=(np.array(p)+r.normal(0,.0022,3) for p in(a,b,c));X.append([B.at((1-t)**2*a_+2*t*(1-t)*b_+t*t*c_) for t in np.linspace(0,1,14)])
    strands(np.array(X),.00045,B.hm)
def tuck(B,P,side):
    # ทัดผมข้างหนึ่งไว้หลังหู: จุดของเส้นผมที่จะบังหูถูกดันไปหลังหู
    o=[o for o in bpy.context.scene.objects if o.type=='CURVES'][-1];x,y,z=B.loc(P.reshape(-1,3)).T
    k=np.clip((.034-z)/.022,0,1)*((x*side>.040)&(y<.114))
    y2=y+np.maximum(0,.114+.18*(y-.05).clip(-.06,.06)-y)*k;x2=x+(np.sign(x)*np.minimum(np.abs(x),.072)-x)*k
    o.data.attributes['position'].data.foreach_set('vector',B.at(np.stack([x2,y2,z],1)).reshape(-1).astype(np.float32))
def greyed(B,style,dark,light,nd,nl,**k):
    hair(B,style,dark,n=nd,**k);hair(B,style,light,n=nl,seed=11,**{**k,'clump':.2})
# ---------- เครื่องแต่งกาย ----------
def coat(B,col,gap=.022,flare=.30,off=.020,lap=.034,var=.08,depth=.19,seed=4):
    # เสื้อคลุม/สูท: เปิดอกเป็นตัว V มีปกแบะสองข้างกับปกหลังคอ
    m=mat(col,'fabric',var=var,scale=30)
    def open_(x,y,q):return q<.05 and not(math.hypot(x,y-.004)<.074 and q>-.045) and not(y<.02 and abs(x)<gap+max(0,q+depth)*flare)
    sh=shell(B,m,off=off,neck=open_,seed=seed,relax=30,folds=.006,thick=.005);bv=B.bv=bvh_of(sh);z=B.nk[2];lm=mat(col,'fabric',var=var*.6,scale=30);edge=mat(col,'fabric',var=0)
    for s in(-1,1):
        rows=[]
        for q in np.linspace(-.012,-depth,22):
            t=(-.012-q)/(depth-.012);xi=gap+max(0,q+depth)*flare+.002;w=lap*(1-t**2.2)+.004
            if .26<t<.36:w*=.62
            row=[front(bv,s*(xi+w*a),z+q,.006+.003*a) for a in np.linspace(0,1,6)]
            if all(p is not None for p in row):rows.append(row)
        grid(rows,lm,.003);tube([tuple(r[-1]) for r in rows],.0022,edge);tube([tuple(r[0]) for r in rows],.0022,edge)
        L=[front(bv,s*(gap+.006),z+q,.005) for q in np.linspace(-depth,-.42,14)];tube([tuple(p) for p in L if p is not None],.0038,edge)
    collar(B,lm,gap=42,bv=bv,h=.022,drop=.040,flare=.020,tip=.004);return bv
def jeans(B,col='#5a7596'):
    bv=open_shirt(B,col,off=.025,gap=.040,flare=.20);z=B.nk[2];m=mat(col,'fabric',var=.3,scale=14)
    for s in(-1,1):
        pocket(B,bv,m,s*.092,-.140,w=.050,h=.052)
        for q,x0,n in((-.137,.070,6),(-.197,.070,6)):stitches(bv,B,x0 if s>0 else -x0-.043,q,n,'#d2a056')
        strip_on(bv,s*.060,z-.075,s*.145,z-.085,.0028,.0028,mat('#c8964e','fabric',var=0),n=16,off=.006,thick=.001)
        p=front(bv,s*.092,z-.146,.012)
        if p is not None:ball(*p,.0052,mat('#c0a878','metal',rough=.4,var=0),(1,.5,1))
def plaid(B,sh_col,c1,c2,sx=.030,sz=.030):
    # ผ้าลายตาราง: สีจากตำแหน่ง x z
    m=bpy.data.materials.new('plaid');m.use_nodes=True;t=m.node_tree;n=t.nodes;L=t.links.new;p=n['Principled BSDF'];p.inputs['Roughness'].default_value=.95
    g=n.new('ShaderNodeNewGeometry');s=n.new('ShaderNodeSeparateXYZ');L(g.outputs['Position'],s.inputs[0])
    def M(op,a,b):
        q=n.new('ShaderNodeMath');q.operation=op
        for i,v in enumerate((a,b)):
            if hasattr(v,'links'):L(v,q.inputs[i])
            else:q.inputs[i].default_value=v
        return q.outputs[0]
    band=lambda o,per,w:M('LESS_THAN',M('FRACT',M('ADD',M('DIVIDE',o,per),20.37),0),w)
    def mix(a,col,f):
        q=n.new('ShaderNodeMix');q.data_type='RGBA'
        if hasattr(a,'links'):L(a,q.inputs[6])
        else:q.inputs[6].default_value=(*hx(a),1)
        q.inputs[7].default_value=(*hx(col),1);L(f,q.inputs[0]);return q.outputs[2]
    c=mix(sh_col,c1,M('MULTIPLY',M('ADD',band(s.outputs[0],sx,.34),band(s.outputs[2],sz,.34)),.5))
    c=mix(c,c2,M('MAXIMUM',band(M('ADD',s.outputs[0],sx*.55),sx,.09),band(M('ADD',s.outputs[2],sz*.55),sz,.09)));L(c,p.inputs['Base Color']);return m
def keys(B,bv,x,z):
    # พวงกุญแจห่วงใหญ่คล้องที่กระเป๋าเสื้อ
    p=front(bv,x,B.nk[2]+z,.014)
    if p is None:return
    X,Y,Z=p;Y-=.006;st=mat('#cfd3da','metal',rough=.25,var=0);br=mat('#d2a94e','metal',rough=.3,var=0)
    strip_on(bv,x,B.nk[2]+z+.030,x,B.nk[2]+z+.006,.011,.011,mat('#4a3524','fabric',var=.1),n=6,off=.012)
    ring(X,Y,Z-.010,.019,.0027,st)
    for i,(a,m,l) in enumerate(((-52,br,.040),(-24,st,.050),(4,br,.044),(30,st,.052),(55,br,.038))):
        r=math.radians(a);bx,bz=X+.019*math.sin(r),Z-.010-.019*math.cos(r);d=np.array([math.sin(r*.6),0,-math.cos(r*.6)]);n=np.array([-d[2],0,d[0]]);y=Y-.0015*(i%3)
        ring(bx+d[0]*.006,y,bz+d[2]*.006,.0065,.0022,m);e=np.array([bx,y,bz])+d*l
        tube([tuple(np.array([bx,y,bz])+d*.011),tuple(e)],.0025,m)
        for t in(.72,.86,.99):
            q=np.array([bx,y,bz])+d*l*t;tube([tuple(q),tuple(q+n*.007)],.002,m)
def pen(B,bv,x,z):
    p=front(bv,x,B.nk[2]+z,.012)
    if p is None:return
    X,Y,Z=p;tube([(X,Y,Z-.028),(X,Y-.001,Z+.022)],.0036,mat('#232a3a','gloss',var=0));tube([(X,Y-.005,Z+.022),(X,Y-.005,Z-.008)],.0013,mat('#cfd3da','metal',var=0));ball(X,Y-.001,Z+.024,.004,mat('#cfd3da','metal',var=0))
# ---------- รายชื่อ ----------
@ch3('kwan')
def _(a):
    B=body('f',.16,.05,{**YF,'eyes/lr-eye-scale-incr':.35,'cheek/lr-cheek-volume-incr':.35,'head/head-oval':.35,'head/head-round':.2,'mouth/mouth-angles-up':.25},a.ex({**smile(.5),'eyebrows-left-up':.2,'eyebrows-right-up':.2}),('#bd8a6c','#a8564f'),yaw=a.yaw+6,pitch=a.pitch-1,roll=-3,**a.k)
    s=tied((.01,.165,-.070),vol=.011,over=1.15,up=.3);hair(B,s,'#23120c',n=15000,nclump=620,clump=.45);tail(B,1,(.016,.150,-.075),ln=.20,fwd=.75);ball(*B.at((.030,.140,-.074)),.019,mat('#8a3a4a','fabric',var=0))
    brows(B,'#1c100b',arch=.0035,thick=.0042);earrings(B)
    bv=shirt(B,'#d8d2c4',btn=None,open_=.010,ccol='#e6e0d2');cardigan(B,'#d98f6c',gap=.040,flare=.26);lanyard(B,bv,'#3f7f74','#eef0ea','#b88a6a')
    B.cam=dict(dist=1.42,dz=-.024,rim='#8aa8ff',warm='#ffc896');return 'u_office',(.12,.42),1
@ch3('wat')
def _(a):
    B=body('m',.22,-.8,{'cheek/lr-cheek-volume-decr':.45,'cheek/lr-cheek-bones-incr':.3,'head/head-scale-horiz-decr':.35,'head/head-oval':.4,'eyes/lr-eye-bag-incr':.8,'nose/nose-scale-vert-incr':.3,'neck/neck-scale-horiz-decr':.45,'neck/neck-scale-vert-incr':.3,'chin/chin-width-incr':.45,'chin/chin-bones-incr':.5,'chin/chin-height-incr':.25,'head/head-square':.25,'mouth/mouth-upperlip-volume-decr':.6,'mouth/mouth-lowerlip-volume-decr':.5},a.ex({'eyebrows-left-inner-up':.4,'eyebrows-right-inner-up':.4,'eye-left-slit':.18,'eye-right-slit':.18,**smile(.14),**a.ex({})}),('#ad7e64','#8a5448'),old=.25,yaw=a.yaw-8,pitch=a.pitch+2,**a.k)
    greyed(B,short(-.022,.036,.011,.45,.007),'#17120f','#96938f',9800,1300,nclump=360,clump=.4)
    brows(B,'#1e1613',arch=.0008,thick=.0066,n=900);creases(B,'#70452f',.75);beard(B,'#2a1e1a',n=900,ln=.0016,rad=.00018);mustache(B,'#2a1e1a',n=160,ln=.0022,rad=.0002)
    shirt(B,'#6d737c',btn=None,open_=.012,ccol='#7a808a');bv=coat(B,'#d4d8de',gap=.030,flare=.36,lap=.036)
    pocket(B,bv,mat('#d4d8de','fabric',var=.04),.092,-.165,w=.052,h=.055,flap=False)
    B.cam=dict(dist=1.55,dz=-.022,rim='#7fb8ff',warm='#ffc290',exposure=.0);return 'u_corr',(.3,.4),-1
@ch3('sumet')
def _(a):
    B=body('m',.48,.3,{'head/head-square':.35,'chin/chin-height-incr':.15,'nose/nose-scale-depth-incr':.25,'eyes/lr-eye-bag-incr':.5,'cheek/lr-cheek-bones-incr':.2},a.ex(smile(.16)),('#b98a70','#8e4a48'),old=.5,yaw=a.yaw+7,pitch=a.pitch-1,**a.k)
    greyed(B,short(.028,.058,.014,.75,.013),'#c6c8cc','#77767c',11000,2200,nclump=420,clump=.6,frizz=.0008)
    brows(B,'#6e6a68',arch=.003,thick=.0058);creases(B,'#7a4a34',.85)
    bv=shirt(B,'#d2d8e4',tie=None,btn=None,open_=.004,ccol='#dde2ec');z=B.nk[2];t=mat('#7a2230','fabric',var=.2,scale=60)
    strip_on(bv,0,z-.066,0,z-.40,.026,.056,t,off=.006);strip_on(bv,0,z-.040,0,z-.074,.038,.022,t,n=6,off=.012,thick=.012)
    cv_=coat(B,'#20242e',gap=.032,flare=.34,off=.022,lap=.040,depth=.21)
    halfrim_=glasses(B,'#2a2624',.0222,3.4,.00125,.72,z=-.002)
    B.cam=dict(dist=1.56,dz=-.028,rim='#6f92ff',warm='#ffd0a0');return 'u_lib',(.72,.4),-1
@ch3('yod')
def _(a):
    B=body('m',.08,-.2,{'chin/chin-width-incr':.3,'chin/chin-bones-incr':.4,'cheek/lr-cheek-volume-decr':.4,'cheek/lr-cheek-bones-incr':.35,'head/head-square':.3,'nose/nose-scale-horiz-incr':.2,'neck/neck-scale-horiz-incr':.25,'torso/measure-shoulder-dist-incr':.3},a.ex(smile(.24)),SK['tan'],yaw=a.yaw-9,pitch=a.pitch,**a.k)
    hair(B,short(.0,.040,.012,.15,.011,messy=.75,fwd=.35),'#0b0807',n=12000,nclump=230,clump=.75,frizz=.0025);brows(B,arch=.002,thick=.0064)
    beard(B,'#1a100c',n=1700,ln=.0022,rad=.00022);mustache(B,'#1a100c',n=240,ln=.0028,rad=.00023)
    polo(B,'#24345e','#2c3f6e');bv=open_shirt(B,'#8d8168',off=.023,gap=.062,flare=.17)
    for s in(-1,1):pocket(B,bv,mat('#8d8168','fabric',var=.15),s*.106,-.150,w=.048,h=.050)
    B.cam=dict(dist=1.56,dz=-.022,rim='#5a9aff',warm='#ffb878');return 'u_pump',(.3,.4),1
@ch3('prim')
def _(a):
    B=body('f',.0,-.3,{**YF,'eyes/lr-eye-scale-incr':.55,'head/head-oval':.55,'chin/chin-height-decr':.2,'mouth/mouth-scale-horiz-decr':.2},a.ex(smile(.2)),('#c59478','#ac5c56'),yaw=a.yaw-6,pitch=a.pitch+1,roll=2,**a.k)
    P=hair(B,long(.020,-.105,vol=.008,ln=.21,out=.15),'#07060a',n=16000,nclump=700,clump=.4,frizz=.0007);tuck(B,P,1);brows(B,arch=.002,thick=.0042)
    bv=shirt(B,'#d4dae6',btn='#aab2c4',open_=.004,ccol='#e0e4ee');pocket(B,bv,mat('#d4dae6','fabric',var=.04),.078,-.135,w=.05,h=.055,flap=False)
    glasses(B,'#23252c',.0228,2.0,.00105,.96,kind='metal')
    B.cam=dict(dist=1.38,dz=-.018,rim='#7a9cff',warm='#ffc4a0',exposure=.0);return 'u_exam',(.3,.45),1
@ch3('jin')
def _(a):
    B=body('m',0,-.75,{'eyes/lr-eye-scale-incr':.3,'chin/chin-width-decr':.35,'head/head-oval':.6,'cheek/lr-cheek-volume-decr':.25,'neck/neck-scale-horiz-decr':.4,'nose/nose-scale-horiz-decr':.3,'eyes/lr-eye-bag-incr':.7},a.ex({'eye-left-slit':.34,'eye-right-slit':.34,'eyebrows-left-inner-up':.15,'eyebrows-right-inner-up':.15,**smile(.1),**a.ex({})}),SK['light'],yaw=a.yaw+9,pitch=a.pitch+6,roll=4,gaze=(0,-.12),**a.k)
    hair(B,bowl(.020,.020,ln=.105,side=-.022,backc=-.050),'#1c100a',n=15000,nclump=240,clump=.75,frizz=.0028)
    brows(B,'#1a0f0a',arch=.0015,thick=.0048)
    big_hood(B,'#24492f','#cfd8c4')
    B.cam=dict(dist=1.56,dz=-.004,rim='#8a9aff',warm='#ffc49a');return 'u_room',(.7,.4),-1
@ch3('aum')
def _(a):
    B=body('f',.0,-.1,{**YF,'eyes/lr-eye-scale-incr':.55,'head/head-round':.55,'cheek/lr-cheek-bones-incr':.35,'mouth/mouth-scale-horiz-incr':.45,'mouth/mouth-angles-up':.5,'mouth/mouth-dimples-in':.8,'nose/nose-scale-horiz-incr':.15},a.ex({**smile(.8),'eyebrows-left-up':.45,'eyebrows-right-up':.45}),SK['tan'],yaw=a.yaw+5,pitch=a.pitch-2,roll=-4,**a.k)
    hair(B,tied((0,.075,.112),vol=.005,over=1.0,up=.15),'#160b07',n=15000,nclump=520,clump=.5,frizz=.0022);bun(B,(.006,.070,.126),.038)
    W=[((-.040,.012,.058),(-.078,-.004,.035),(-.070,.004,-.062)),((.046,.018,.056),(.082,.000,.020),(.068,.008,-.048)),((.010,.064,.160),(.052,.050,.178),(.060,.060,.136))]
    wisps(B,W,'#160b07');brows(B,'#160d09',arch=.0042,thick=.0046);earrings(B,'#c9ccd6')
    tee(B,'#e8b32a',r=.064,v=.052);jeans(B)
    B.cam=dict(dist=1.64,dz=-.010,rim='#70c8ff',warm='#ffd09a');return 'u_canteen',(.14,.42),1
@ch3('boonma')
def _(a):
    B=body('m',1.0,.15,{'cheek/lr-cheek-volume-incr':.3,'head/head-round':.55,'eyes/lr-eye-bag-incr':.7,'nose/nose-scale-horiz-incr':.3,'mouth/mouth-angles-up':.4,'mouth/mouth-laugh-lines-out':1.0},a.ex({**smile(.95),'eye-left-slit':.3,'eye-right-slit':.3,'eyebrows-left-up':.35,'eyebrows-right-up':.35,**a.ex({})}),('#a97458','#8a4844'),old=1,yaw=a.yaw-6,pitch=a.pitch-2,roll=3,**a.k)
    hl=((0,.098),(20,.098),(32,.092),(40,.068),(46,.030),(49,-.006),(58,-.022),(66,.004),(80,.014),(98,.006),(112,-.016),(135,-.052),(180,-.068))
    hair(B,short(.02,.032,.016,.3,.006,messy=.35),'#e8e8ea',n=2600,line=hl,nclump=300,clump=.3,frizz=.002,rad=.0004)
    brows(B,'#cfceca',arch=.0045,thick=.0052,n=420);creases(B,'#633420',1.25)
    m=plaid(B,'#4f98a8','#1f4f78','#f0e2b0',.038,.038)
    sh=shell(B,m,off=.012,neck=neckline(v=.090,low=True),seed=3);bv=B.bv=bvh_of(sh);collar(B,m,gap=34,bv=bv,drop=.056,flare=.026)
    strip_on(bv,0,B.nk[2]-.105,0,B.nk[2]-.40,.026,.026,m,off=.003,thick=.002);buttons(bv,B,mat('#f0ead8','gloss',var=0),z0=-.125)
    pocket(B,bv,m,.080,-.140,flap=False)
    B.cam=dict(dist=1.56,dz=-.028,rim='#90c0ff',warm='#ffd4a0');return 'u_dorm_d',(.72,.35),-1
@ch3('terd')
def _(a):
    # ใบหน้ามีเค้าเดียวกับ aum: ตา หัวกลม ปากกว้าง ลักยิ้ม ผิว
    B=body('m',.38,.3,{'eyes/lr-eye-scale-incr':.4,'head/head-round':.55,'cheek/lr-cheek-bones-incr':.35,'mouth/mouth-scale-horiz-incr':.45,'mouth/mouth-angles-up':.5,'mouth/mouth-dimples-in':.8,'nose/nose-scale-horiz-incr':.2,'eyes/lr-eye-bag-incr':.4,'chin/chin-width-incr':.25},a.ex({**smile(.42),**crook(.75),'eyebrows-left-up':.3,'eyebrows-right-up':.3}),SK['tan'],old=.4,yaw=a.yaw+4,pitch=a.pitch-1,roll=4,**a.k)
    greyed(B,short(-.026,.030,.012,.35,.006),'#140e0c','#b4b2ae',9500,1700,nclump=380,clump=.35)
    brows(B,'#160d09',arch=.0042,thick=.0062);creases(B,'#5c301f',.8)
    mustache(B,'#1a1210',n=900,w=.027,th=.008,ln=.008);mustache(B,'#8e8a86',n=160,w=.026,th=.007,ln=.008)
    bv=shirt(B,'#a08c5c',btn='#4a3e28',open_=.020,ccol='#ad9966');m=mat('#a08c5c','fabric',var=.06,scale=9)
    for s in(-1,1):pocket(B,bv,m,s*.080,-.112)
    for s in(-1,1):strip_on(bv,s*.066,B.nk[2]-.008,s*.140,B.nk[2]-.034,.022,.022,mat('#86744a','fabric',var=.08),n=12,off=.008)
    pen(B,bv,-.066,-.104);keys(B,bv,.078,-.092)
    # นาฬิกาที่ข้อมือขวา (อยู่ต่ำกว่ากรอบภาพครึ่งตัว)
    w=B.pt('joint-r-hand');box(w[0],w[1]-.035,w[2]+.04,.032,.008,.026,mat('#c9ccd6','metal',var=0),.004)
    B.cam=dict(dist=1.62,dz=-.046,rim='#7a9cff',warm='#ffc488');return 'u_dorm',(.3,.5),1
if __name__=='__main__':
    K=[x for x in sys.argv[1:] if x in K3];an='a' in sys.argv
    if 'c' not in sys.argv:
        for k in K:
            for i in range(8 if an else 1):chars.render(k,i,1.5 if an else 1.25).save(f'{OUT}/{k}.png')
            json.dump(chars.BG[k],open(f'{OUT}/_{k}.json','w'))
    else:
        for k in K:
            bg,at=json.load(open(f'{OUT}/_{k}.json'));st=Image.new('RGB',(N*8,N))
            for i in range(8):st.paste(chars.comp(f'{OUT}/_p_{k}_{i}.png',bg,at),(N*i,0))
            q=st.quantize(160,Image.MEDIANCUT,dither=Image.Dither.NONE);q.save(f'{OUT}/{k}_a.png',optimize=True);q.crop((0,0,N,N)).save(f'{OUT}/{k}.png',optimize=True)
