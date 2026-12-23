# ปั้นตัวละครครึ่งตัวด้วย Blender แล้วแปลงเป็นภาพพิกเซล 192x192
# รูปร่างคนตั้งต้น: ข้อมูล MPFB2/MakeHuman (CC0) จากโฟลเดอร์ anny/data/mpfb2 ของแพ็กเกจ anny ใน PyPI ชี้ด้วย MH=<โฟลเดอร์>
# หน้า ผม คิ้ว ตา เสื้อผ้า ปั้นเองในไฟล์นี้ · หน้าหันไปทาง -y หน่วยเมตร
import bpy,math,os,json,gzip,random
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from blib import hx,mat,lamp,OUT
from PIL import Image,ImageEnhance
MH=os.environ['MH'];N=192
_c={}
def _obj():
    if 'o' in _c:return _c['o']
    V=[];T=[];F=[];g=''
    for l in open(MH+'/3dobjs/base.obj'):
        a=l.split()
        if not a:continue
        if a[0]=='v':V.append([float(x) for x in a[1:4]])
        elif a[0]=='vt':T.append([float(x) for x in a[1:3]])
        elif a[0]=='g':g=a[1]
        elif a[0]=='f':F.append((g,[tuple(int(q)-1 for q in x.split('/')[:2]) for x in a[1:]]))
    _c['o']=(np.array(V),np.array(T),F);return _c['o']
def _tg(p):
    if p in _c:return _c[p]
    i=[];d=[]
    for l in gzip.open(f'{MH}/targets/{p}.target.gz','rt'):
        a=l.split()
        if len(a)==4 and a[0][0]!='#':i.append(int(a[0]));d.append([float(x) for x in a[1:]])
    _c[p]=(np.array(i,int),np.array(d,float).reshape(-1,3));return _c[p]
UN='expression/units/asian/'
# หุ่นคน: sex f/m · age -1=เด็ก 0=หนุ่มสาว 1=ชรา · weight -1..1 · face={ชื่อ target: น้ำหนัก} (ขึ้นต้น lr- = ทั้งสองข้าง) · expr แบบเดียวกันจากโฟลเดอร์ expression
def verts(sex,age,weight,face,expr):
    V,_,_=_obj();V=V.copy();s={'f':'female','m':'male'}[sex]
    def add(p,w):
        if w:
            i,d=_tg(p);np.add.at(V,i,d*w)
    for ag,w in(('young',1-abs(age)),('old',max(0,age)),('child',max(0,-age))):
        if not w:continue
        add(f'macrodetails/asian-{s}-{ag}',w)
        for wn,ww in(('averageweight',1-abs(weight)),('maxweight' if weight>0 else 'minweight',abs(weight))):add(f'macrodetails/universal-{s}-{ag}-averagemuscle-{wn}',w*ww)
    face={**face,'eyes/lr-eye-scale-incr':face.get('eyes/lr-eye-scale-incr',0)+.35}
    for D,pre in((face,''),(expr,UN)):
        for k,w in D.items():
            d,n=k.split('/') if not pre else ('',k)
            for q in(('l-','r-') if n.startswith('lr-') else ('',)):
                m=n[3:] if q else n
                add((pre+m) if pre else f'{d}/{q}{m}',w)
    return V
def _w():
    if 'w' not in _c:
        d=json.load(open(MH+'/rigs/standard/weights.default.json'));_c['w']=d.get('weights',d)
    return _c['w']
def _vg():
    if 'g' not in _c:_c['g']=json.load(open(MH+'/mesh_metadata/basemesh_vertex_groups.json'))
    return _c['g']
def jc(V,n):
    a,b=_vg()[n][0];return V[a:b+1].mean(0)
def rot(V,c,ax,deg,w):
    a=math.radians(deg);ax=np.array(ax,float);ax/=np.linalg.norm(ax);P=V-c;R=P*math.cos(a)+np.cross(ax,P)*math.sin(a)+np.outer(P@ax,ax)*(1-math.cos(a));return V+(R-P)*w[:,None]
def wsum(n,pred):
    w=np.zeros(n)
    for b,l in _w().items():
        if pred(b):
            for i,x in l:w[i]+=x
    return np.clip(w,0,1)
# ลดแขนลง แล้วหันหัว (yaw ซ้ายขวา pitch ก้มเงย roll เอียง) หายใจ = อกขยายเล็กน้อย
def pose(V,arm=38,yaw=0,pitch=0,roll=0,breath=0):
    n=len(V);f=lambda b,k:any(b.lower().startswith(x) for x in k)
    for s,sg in(('l',-1),('r',1)):
        L='.L' if s=='l' else '.R';w=wsum(n,lambda b:b.endswith(L) and f(b,('upperarm','lowerarm','wrist','finger','metacarpal','hand')))
        V=rot(V,jc(V,f'joint-{s}-shoulder'),(0,0,1),sg*arm,w)
        w=wsum(n,lambda b:b.endswith(L) and f(b,('shoulder','clavicle')));V=rot(V,jc(V,f'joint-{s}-clavicle'),(0,0,1),sg*4,w)
    aw=wsum(n,lambda b:f(b,('upperarm','lowerarm','wrist','shoulder')));V=V.copy();V[:,0]*=1-.17*aw;V[:,1]-=.16*aw;V[:,2]*=1-.10*aw
    if breath:
        w=wsum(n,lambda b:f(b,('spine01','spine02','spine03','breast','shoulder','clavicle','upperarm','lowerarm')));V=V+np.outer(w,(0,.06*breath,.05*breath));h=wsum(n,lambda b:f(b,HEAD));V=V+np.outer(h,(0,.05*breath,0))
    hw=wsum(n,lambda b:f(b,HEAD));nw=wsum(n,lambda b:f(b,('neck',)));w=np.clip(hw+nw*.45,0,1)
    # จุดในหัวที่ไม่มีน้ำหนักกระดูก (ตา ขนตา ฟัน) ไปกับหัวเต็มที่
    for k in _vg():
        if any(x in k for x in('eye','teeth','tongue','lid','joint-head','joint-mouth','joint-jaw')) or k=='helper-hair':
            for a,b in _vg()[k]:w[a:b+1]=1
    c=jc(V,'joint-neck')
    I=np.eye(3)
    for ax,d in(((0,1,0),yaw),((1,0,0),pitch),((0,0,1),roll)):V=rot(V,c,ax,d,w);I=rot(I,np.zeros(3),ax,d,np.ones(3))
    _c['R']=I;return V
HEAD=('head','jaw','eye','oculi','orbicularis','levator','risorius','oris','temporalis','tongue','special')
cv=lambda V:np.stack([V[:,0],-V[:,2],V[:,1]],1)*.1
def mesh(name,P,faces,m,uv=None,sub=1,smooth=True):
    used=sorted({i for f in faces for i in f});ix={v:i for i,v in enumerate(used)};me=bpy.data.meshes.new(name);me.from_pydata([tuple(P[i]) for i in used],[],[[ix[i] for i in f] for f in faces]);o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o)
    if uv:
        l=me.uv_layers.new();k=0
        for f in uv:
            for t in f:l.data[k].uv=t;k+=1
    if m:me.materials.append(m)
    if smooth:me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    if sub:
        q=o.modifiers.new('s','SUBSURF');q.levels=q.render_levels=sub
    return o
def skin(color,lips,blush=.25,old=0):
    m=bpy.data.materials.new('skin');m.use_nodes=True;t=m.node_tree;n=t.nodes;L=t.links.new;p=n['Principled BSDF'];p.inputs['Roughness'].default_value=.48;p.inputs['Subsurface Weight'].default_value=.18;p.inputs['Subsurface Radius'].default_value=(.012,.005,.003);p.inputs['Subsurface Scale'].default_value=1;p.inputs['Specular IOR Level'].default_value=.35
    mix=lambda a,b,f:(lambda x:(x.__setattr__('data_type','RGBA'),L(a,x.inputs[6]) if hasattr(a,'links') else x.inputs[6].__setattr__('default_value',(*a,1)),x.inputs[7].__setattr__('default_value',(*b,1)),L(f,x.inputs[0]) if hasattr(f,'links') else x.inputs[0].__setattr__('default_value',f),x.outputs[2])[-1])(n.new('ShaderNodeMix'))
    no=n.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=22;no.inputs['Detail'].default_value=6;co=n.new('ShaderNodeTexCoord');L(co.outputs['Object'],no.inputs['Vector']);mr=n.new('ShaderNodeMapRange');mr.inputs[1].default_value=.35;mr.inputs[2].default_value=.75;mr.inputs[4].default_value=.35;L(no.outputs[0],mr.inputs[0])
    base=hx(color);c=mix(base,tuple(x*y for x,y in zip(base,(.72,.52,.46))),mr.outputs[0])
    def mask(f,k):
        i=n.new('ShaderNodeTexImage');i.image=bpy.data.images.load(f'{MH}/textures/{f}',check_existing=True);i.image.colorspace_settings.name='Non-Color';q=n.new('ShaderNodeMath');q.operation='MULTIPLY';q.inputs[1].default_value=k;L(i.outputs[0],q.inputs[0]);return q.outputs[0]
    c=mix(c,hx(lips),mask('mpfb_lips.jpg',.85));c=mix(c,tuple(x*y for x,y in zip(base,(.62,.4,.38))),mask('mpfb_eyelids.jpg',.45))
    L(c,p.inputs['Base Color']);bu=n.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.06+old*.2;bu.inputs['Distance'].default_value=.002;n2=n.new('ShaderNodeTexNoise');n2.inputs['Scale'].default_value=260 if not old else 90;L(co.outputs['Object'],n2.inputs['Vector']);L(n2.outputs[0],bu.inputs['Height']);L(bu.outputs[0],p.inputs['Normal']);return m
def eyemat(iris):
    m=bpy.data.materials.new('eye');m.use_nodes=True;t=m.node_tree;n=t.nodes;L=t.links.new;p=n['Principled BSDF'];p.inputs['Roughness'].default_value=.08;p.inputs['Coat Weight'].default_value=1
    co=n.new('ShaderNodeTexCoord');s=n.new('ShaderNodeSeparateXYZ');L(co.outputs['Object'],s.inputs[0]);r=n.new('ShaderNodeValToRGB');e=r.color_ramp.elements
    mr=n.new('ShaderNodeMapRange');mr.inputs[1].default_value=-1;mr.inputs[2].default_value=-.6;L(s.outputs[1],mr.inputs[0]);L(mr.outputs[0],r.inputs[0])
    i=hx(iris);e[0].position=0;e[0].color=(.004,.004,.005,1);e[1].position=1;e[1].color=(.62,.6,.57,1)
    for q,c in((.055,(.004,.004,.005)),(.075,i),(.24,tuple(x*.55 for x in i)),(.29,(.01,.008,.008)),(.35,(.68,.66,.63))):
        z=e.new(q);z.color=(*c,1)
    L(r.outputs[0],p.inputs['Base Color']);return m
class Body:pass
def body(sex='m',age=0,weight=0,face={},expr={},skin_=('#b98262','#9a5148'),iris='#3a2314',gaze=(0,0),old=0,**ps):
    V0,T,F=_obj();B=Body();B.raw=pose(verts(sex,age,weight,face,expr),**ps);B.R=_c['R'];B.sex=sex;P=B.P=cv(B.raw);bf=[f for g,f in F if g=='body'];B.skin=skin(*skin_,old=old)
    B.o=mesh('body',P,[[a for a,_ in f] for f in bf],B.skin,uv=[[T[b] for _,b in f] for f in bf],sub=2);B.faces=[[a for a,_ in f] for f in bf]
    B.tights=[[a for a,_ in f] for g,f in F if g=='helper-tights']
    B.bvh=BVHTree.FromPolygons([tuple(p) for p in P[:13380]],B.faces);em=eyemat(iris);B.eye=[]
    for s in'lr':
        a,b=_vg()[f'helper-{s}-eye'][0];Q=P[a:b+1];c=(Q.max(0)+Q.min(0))/2;r=np.linalg.norm(Q-c,axis=1).max()*.985;B.eye.append((c,r))
    fwd=B.dirv((0,-1,0))
    for c,r in B.eye:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32,location=c);o=bpy.context.object;o.scale=(r,)*3;d=Vector(fwd)+Vector((gaze[0],0,gaze[1]));o.rotation_euler=d.to_track_quat('-Y','Z').to_euler();o.data.materials.append(em)
        for f in o.data.polygons:f.use_smooth=True
    lm=mat('#0b0706','fabric',var=0)
    L=[f for g,f in F if 'eyelashes' in g];pl=P.copy()
    # ขนตา: ใช้แผ่นขนตาหดเข้าหาเปลือกตา ให้เป็นเส้นขอบตาบาง ๆ
    for s,(c,r) in zip('lr',B.eye):
        for q in(1,2):
            for a,b in _vg()[f'helper-{s}-eyelashes-{q}']:
                d=P[a:b+1]-c;l=np.linalg.norm(d,axis=1)[:,None];lim=r*(1.16 if q==1 else 1.1);pl[a:b+1]=c+d/l*np.minimum(l,lim+(l-lim).clip(0)*.35)
    mesh('lash',pl,[[a for a,_ in f] for f in L],lm,sub=1);return B
def _pt(B,n):return cv(jc(B.raw,n)[None])[0]
# ทิศหรือจุดในกรอบของหัว: x = ซ้ายของตัวละคร (ขวาของภาพ) y = หลังหัว z = ขึ้น · จุดวัดจากกึ่งกลางตา
def _dir(B,v):v=np.asarray(v,float);M=np.array([cv(a[None])[0]*10 for a in B.R]);return v[...,0:1]*M[0]+v[...,1:2]*-M[2]+v[...,2:3]*M[1]
def _at(B,v):return (B.eye[0][0]+B.eye[1][0])/2+B.dirv(v)
def _loc(B,p):
    M=np.array([cv(a[None])[0]*10 for a in B.R]);d=np.asarray(p)-(B.eye[0][0]+B.eye[1][0])/2;return np.stack([d@M[0],d@-M[2],d@M[1]],-1)
Body.pt=_pt;Body.dirv=_dir;Body.at=_at;Body.loc=_loc
# ---------- ผม คิ้ว หนวด ----------
def hairmat(color,rough=.32):
    m=bpy.data.materials.new('hair');m.use_nodes=True;t=m.node_tree;t.nodes.clear();h=t.nodes.new('ShaderNodeBsdfHairPrincipled');h.parametrization='COLOR';h.inputs['Color'].default_value=(*hx(color),1);h.inputs['Roughness'].default_value=rough;h.inputs['Radial Roughness'].default_value=.4;h.inputs['Random Roughness'].default_value=.3;o=t.nodes.new('ShaderNodeOutputMaterial');t.links.new(h.outputs[0],o.inputs[0]);return m
def strands(P,rad,m,taper=.25):
    # P: (เส้น, จุด, 3)
    n,k,_=P.shape;c=bpy.data.hair_curves.new('h');c.add_curves([k]*n);c.attributes['position'].data.foreach_set('vector',P.reshape(-1).astype(np.float32))
    a=c.attributes.get('radius') or c.attributes.new('radius','FLOAT','POINT');t=np.linspace(0,1,k);R=np.outer(np.broadcast_to(rad,n),1-(1-taper)*t**2);a.data.foreach_set('value',R.reshape(-1).astype(np.float32));o=bpy.data.objects.new('h',c);bpy.context.collection.objects.link(o);c.materials.append(m);return o
HL=((0,.064),(18,.063),(29,.056),(37,.044),(43,.022),(49,-.006),(58,-.022),(66,.004),(80,.014),(98,.006),(112,-.016),(135,-.052),(180,-.068))
def scalp(B,n,rng,line=HL,dz=0):
    ear=np.zeros(len(B.P),bool)
    for s in'lr':
        i,d=_tg(f'ears/{s}-ear-scale-incr');m_=np.linalg.norm(d,axis=1);ear[i[m_>.3*m_.max()]]=1
    L=B.loc(B.P);ear&=(np.abs(L[:,0])>.0735)|((L[:,1]<.105)&(L[:,1]>.055)&(L[:,2]<.012));F=np.array([f for f in B.faces if len(f)==4 and not ear[f].any()]);C=L[F].mean(1);az=np.degrees(np.arctan2(np.abs(C[:,0]),-(C[:,1]-.088)));z0=np.interp(az,*zip(*line))+dz;ok=(C[:,2]>z0-.004)&(np.linalg.norm(C-[0,.09,.03],axis=1)<.17);F=F[ok]
    # รากผมชุดเดียวกันทุกเฟรมของคนเดียวกัน ไม่อย่างนั้นปอยผมกระตุกตอนหายใจ (ล้าง _SC เมื่อเริ่มคนใหม่)
    key=(n,dz)
    if key not in _SC:
        Q=B.P[F];ar=np.linalg.norm(np.cross(Q[:,2]-Q[:,0],Q[:,3]-Q[:,1]),axis=1);i=rng.choice(len(F),n,p=ar/ar.sum());u,v=rng.random((2,n,1));p=_quad(B.P[F[i]],u,v)[0]
        q=B.loc(p);az=np.degrees(np.arctan2(np.abs(q[:,0]),-(q[:,1]-.088)));k=q[:,2]>np.interp(az,*zip(*line))+dz+rng.normal(0,.0015,n);_SC[key]=(F[i][k],u[k],v[k],q[k],az[k])
    G,u,v,q,az=_SC[key];p,nn=_quad(B.P[G],u,v);return p,nn,q.copy(),az.copy()
_SC={}
def _quad(Q,u,v):
    p=(Q[:,0]*(1-u)+Q[:,1]*u)*(1-v)+(Q[:,3]*(1-u)+Q[:,2]*u)*v;nn=np.cross(Q[:,2]-Q[:,0],Q[:,3]-Q[:,1]);return p,nn/np.linalg.norm(nn,axis=1)[:,None]
# ปลูกผม: style(q,az,rng) -> dict(len, dir (ทิศหวีในกรอบหัว), lift ความฟูที่โคน, stiff ความเร็วที่หันไปตามทิศหวี, grav, thick ความหนาชั้นผม, cut ความสูงปลายผม)
def hair(B,style,color='#0d0a0c',n=15000,k=16,rad=.00055,clump=.55,nclump=420,curl=0,frizz=.0012,seed=4,line=HL,dz=0,m=None):
    rng=np.random.default_rng(seed);p,nn,q,az=scalp(B,n,rng,line,dz);n=len(p);rng=np.random.default_rng(seed+1);S=style(q,az,rng);g=lambda k_,d:np.broadcast_to(np.asarray(S.get(k_,d),float),(n,)).copy()
    ln=g('len',.05)*rng.uniform(.86,1.06,n);lift=g('lift',.5);st=g('stiff',.35);gr=g('grav',0);th=g('thick',.012)*rng.random(n)**.7;cut=g('cut',-9);D=np.asarray(S['dir'],float);D=D/np.linalg.norm(D,axis=1)[:,None]
    d=nn*lift[:,None]+B.dirv(D)*(1-lift[:,None]);d/=np.linalg.norm(d,axis=1)[:,None];X=[p];done=np.zeros(n,bool);wd=B.dirv(D);ph=rng.random(n)*6.28
    for j in range(1,k):
        t=wd+np.array([0,0,-1.])*(gr*(j/k)**.7)[:,None]
        if 'dir2' in S:u_=(j/k)**S.get('fall',.5);t=wd*(1-u_)+B.dirv(np.asarray(S['dir2'],float))*u_+np.array([0,0,-1.])*(gr*u_)[:,None]
        t/=np.linalg.norm(t,axis=1)[:,None]+1e-9;d=d*(1-st)[:,None]+t*st[:,None];d/=np.linalg.norm(d,axis=1)[:,None]+1e-9;x=X[-1]+d*(ln/(k-1))[:,None]
        off=.0015+th*np.minimum(1,j/4)
        for i in range(n):
            if done[i]:continue
            h=B.bvh.find_nearest(Vector(x[i]),.06)
            if h[0] is None:continue
            v=x[i]-np.array(h[0]);s=float(v@np.array(h[1]));L=np.linalg.norm(v)
            if s<0 or L<off[i]:
                y=np.array(h[0])+np.array(h[1])*off[i];x[i]=y;e=y-X[-1][i];l=np.linalg.norm(e);d[i]=e/l if l>1e-6 else d[i]
        z=B.loc(x)[:,2];done|=z<cut;x[done]=X[-1][done]+d[done]*1e-5;X.append(x)
    P=np.stack(X,1);t=np.linspace(0,1,k)
    if clump:
        gi=rng.choice(n,min(nclump,n),False);from_=np.linalg.norm(p[:,None]-p[gi][None],axis=2).argmin(1);w=clump*t**1.4;P=P+(P[gi][from_]-P)*w[None,:,None];ph=ph[gi][from_]
    if curl:P=P+curl*(t[None,:,None]**.6)*np.stack([np.cos(t*9+ph[:,None]),np.sin(t*9+ph[:,None]),.4*np.sin(t*7+ph[:,None])],-1)
    P=P+np.cumsum(rng.normal(0,frizz/4,P.shape),1)*t[None,:,None];B.hm=m or hairmat(color);strands(P,rad,B.hm);return P
# เส้นขนบนหน้า: วางตามแนว (x,z) ในกรอบหัว ฉายจากด้านหน้าลงบนผิว
def facial(B,pts,dirs,ln,color,rad=.00035,seed=1,out=.25,k=5):
    rng=np.random.default_rng(seed);P=[]
    for (x,z),(dx,dz) in zip(pts,dirs):
        o=B.at((x,-.12,z));h=B.bvh.ray_cast(Vector(o),Vector(B.dirv((0,1,0))),.3)
        if h[0] is None:continue
        p=np.array(h[0]);nn=np.array(h[1]);d=B.dirv((dx,0,dz));d=d-nn*(d@nn);d=d/np.linalg.norm(d)+nn*out;l=ln*rng.uniform(.7,1.15);P.append([p-nn*.0004+d*l*t-nn*out*l*t*t*.8 for t in np.linspace(0,1,k)])
    strands(np.array(P),rad,hairmat(color,.4))
# คิ้ว: arch โค้ง tilt เอียงปลาย thick หนา up ยก (สีหน้า)
def brows(B,color='#120c0a',arch=.003,tilt=0,thick=.0062,y=.0175,x0=.0125,x1=.049,n=700,up=0,inner=0,seed=2):
    rng=np.random.default_rng(seed)
    for s in(-1,1):
        t=rng.random(n);u=rng.uniform(-.5,.5,n);w=thick*np.where(t<.65,.72+.45*t,np.maximum(.12,1.02*(1-(t-.65)/.38)));x=x0+(x1-x0)*t;z=y+up+arch*np.sin(np.pi*np.minimum(1,t/.68*.5+.02))+(-.0075+tilt)*np.maximum(0,t-.62)/.38+inner*(1-t)**2+u*w
        facial(B,np.stack([s*x,z],1),np.stack([s*np.ones(n),.75*(1-t)**1.5-.42*t-u*.6],1),.0075,color,seed=seed+s)
# ---------- เสื้อผ้า ----------
def _nrm(P,F):
    N=np.zeros_like(P)
    for a in(0,1,2,3):
        b,c=(a+1)%4,(a+3)%4;v=np.cross(P[F[:,b]]-P[F[:,a]],P[F[:,c]]-P[F[:,a]]);np.add.at(N,F[:,a],v)
    return N/(np.linalg.norm(N,axis=1)[:,None]+1e-12)
def _relax(P,F,it,keep=None):
    E=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,3]],F[:,[3,0]]]);E=np.concatenate([E,E[:,::-1]]);deg=np.bincount(E[:,0],minlength=len(P))[:,None]
    for _ in range(it):
        S=np.zeros_like(P);np.add.at(S,E[:,0],P[E[:,1]]);Q=np.where(deg>0,S/np.maximum(deg,1),P);P=P*.45+Q*.55
        if keep is not None:P[keep]=0
    return P
def subdiv(P,F):
    E={};Q=list(P);G=[]
    def mid(a,b):
        k=(min(a,b),max(a,b))
        if k not in E:E[k]=len(Q);Q.append((P[a]+P[b])/2)
        return E[k]
    for f in F:
        c=len(Q);Q.append(P[f].mean(0));m=[mid(f[i],f[(i+1)%4]) for i in range(4)]
        for i in range(4):G.append([f[i],m[i],c,m[i-1]])
    return np.array(Q),np.array(G)
# เปลือกผ้าหุ้มลำตัว: neck(x,y,z,c) = True คือยังเป็นผ้า · off ความหลวม · folds ความลึกรอยยับ
def shell(B,m,off=.009,neck=None,low=.42,folds=.006,relax=26,thick=.003,seed=0):
    F=np.array([f for f in B.tights if len(f)==4]);P=B.P.copy();nk=B.pt('joint-neck');B.nk=nk;F=F[P[F][:,:,2].min(1)>nk[2]-low-.08];P,F=subdiv(P,F);P,F=subdiv(P,F);N=_nrm(P,F);P=P+N*off;P=_relax(P,F,relax);N=_nrm(P,F)
    # ดันออกไม่ให้จมผิว
    for i in np.unique(F):
        h=B.bvh.find_nearest(Vector(P[i]),.1)
        if h[0] is not None:
            v=(P[i]-np.array(h[0]))@np.array(h[1])
            if v<off*.55:P[i]=np.array(h[0])+np.array(h[1])*off*.55
    C=P[F].mean(1);ok=(C[:,2]>nk[2]-low)
    if neck:ok&=np.array([bool(neck(*(c-nk))) for c in C])
    F=F[ok];e={}
    for f in F:
        for i in range(4):k=(min(f[i],f[(i+1)%4]),max(f[i],f[(i+1)%4]));e[k]=e.get(k,0)+1
    # ขอบผ้าเรียบ ไม่เป็นฟันปลา
    be=np.array([k for k,v in e.items() if v==1]);be=np.concatenate([be,be[:,::-1]]);bd=np.unique(be[:,0]);dg=np.bincount(be[:,0],minlength=len(P))[:,None]
    for _ in range(14):Z=np.zeros_like(P);np.add.at(Z,be[:,0],P[be[:,1]]);P[bd]=P[bd]*.4+.6*(Z[bd]/dg[bd])
    o=mesh('cloth',P,F.tolist(),m,sub=0);q=o.modifiers.new('t','SOLIDIFY');q.thickness=thick;q.offset=1;q=o.modifiers.new('s','SUBSURF');q.levels=q.render_levels=1
    if folds:
        tx=bpy.data.textures.new('w','CLOUDS');tx.noise_scale=.085;tx.noise_depth=2;e=bpy.data.objects.new('e',None);bpy.context.collection.objects.link(e);e.scale=(.55,1,1.5);e.location=(seed*.37,0,seed*.21);q=o.modifiers.new('d','DISPLACE');q.texture=tx;q.strength=folds*2;q.mid_level=.5;q.texture_coords='OBJECT';q.texture_coords_object=e
    B.cloth=o;return o
# แนวคอเสื้อ: วงรอบคอ r กับปากคอ V ลึก v กว้าง w (หน่วยเมตร วัดจาก joint-neck)
def neckline(r=.062,v=.058,w=.42,low=False):
    if low:
        def g(x,y,z):
            h=math.hypot(x,y-.004);f=(1-(y-.004)/max(h,1e-6))/2;return z<.06 and not(h<.088 and z>-.030*f**1.2+.030*(1-f)-.004) and not(y<0 and abs(x)<(z+v)*w)
        return g
    return lambda x,y,z:z<.06 and not(math.hypot(x,y-.004)<r and z>-.045) and not(y<0 and abs(x)<(z+v)*w)
def bvh_of(*obs):
    dg=bpy.context.evaluated_depsgraph_get();dg.update();V=[];F=[]
    for o in obs:
        e=o.evaluated_get(dg);me=e.to_mesh();b=len(V);V+=[tuple(o.matrix_world@v.co) for v in me.vertices];F+=[[b+i for i in p.vertices] for p in me.polygons];e.to_mesh_clear()
    return BVHTree.FromPolygons(V,F)
# จุดบนผ้าด้านหน้า ณ (x,z) โลก
def front(bv,x,z,off=.002):
    h=bv.ray_cast(Vector((x,-1,z)),Vector((0,1,0)),3);return None if h[0] is None else np.array(h[0])+np.array([0,-off,0])
def grid(rows,m,thick=.0025,sub=2,cyc=False):
    P=np.array([p for r in rows for p in r]);w=len(rows[0]);F=[]
    for j in range(len(rows)-1):
        for i in range(w if cyc else w-1):F.append([j*w+i,j*w+(i+1)%w,(j+1)*w+(i+1)%w,(j+1)*w+i])
    o=mesh('g',P,F,m,sub=0)
    if thick:q=o.modifiers.new('t','SOLIDIFY');q.thickness=thick;q.offset=0
    if sub:q=o.modifiers.new('s','SUBSURF');q.levels=q.render_levels=sub
    return o
# รอบคอ: รัศมีผิวคอที่มุม a (0=หน้า) สูง z
def neckr(B,a,z):
    c=np.array([B.nk[0],B.nk[1],z]);d=np.array([math.sin(a),-math.cos(a),0]);h=B.bvh.ray_cast(Vector(c+d*.16),Vector(-d),.2);return c,d,(.16-h[3]) if h[0] is not None else .06
# ปกเชิ้ต: gap = มุมเปิดด้านหน้า (องศา) h สูง drop ปลายปกยาว z0 ฐานเทียบ joint-neck
def collar(B,m,gap=9,h=.03,drop=.052,z0=-.004,flare=.021,tip=.022,back=.03,bv=None):
    A=np.radians(np.linspace(gap,360-gap,45));R=[[],[],[],[],[]]
    for a in A:
        f=(1+math.cos(a))/2;zb=B.nk[2]+z0-.040*f**1.2+.022*(1-f);c,d,r=neckr(B,a,zb+h*.6);r=max(.045,min(r,.085))+.006;e=max(0,1-abs((a if a<math.pi else 2*math.pi-a)-math.radians(gap))/.75)
        up=np.array([0,0,1]);b=c*[1,1,0]+up*zb;R[0].append(b+d*(r+.004));R[1].append(b+d*r+up*h);R[2].append(b+d*(r+.004)+up*(h+.003))
        s=np.array([math.copysign(1,d[0]),0,0]);D=back*(1-e)+drop*e
        R[3].append(b+d*(r+flare*.8)+up*(h-D*.45)+s*tip*.35*e);R[4].append(b+d*(r+flare+.012*(1-f)-.006*e)+up*(h-D)+s*tip*e)
    if bv:
        # ปกพับต้องอยู่นอกผ้าเสมอ
        for j,of in((2,.004),(3,.007),(4,.008)):
            for i,p in enumerate(R[j]):
                h=bv.find_nearest(Vector(p),.08)
                if h[0] is None:continue
                n=np.array(h[1]);v=(p-np.array(h[0]))@n
                if v<of and (j>2 or v>-.02):R[j][i]=np.array(h[0])+n*of
        for j in(2,3,4):
            Q=np.array(R[j]);
            for _ in range(3):Q[1:-1]=Q[1:-1]*.5+(Q[:-2]+Q[2:])*.25
            R[j]=list(Q)
    return grid(R,m)
def strip_on(bv,x0,z0,x1,z1,w0,w1,m,n=14,off=.003,thick=.003):
    A=[];C=[]
    for t in np.linspace(0,1,n):
        x=x0+(x1-x0)*t;z=z0+(z1-z0)*t;w=(w0+(w1-w0)*t)/2;dx,dz=(z0-z1),(x1-x0);l=math.hypot(dx,dz);dx/=l;dz/=l;a=front(bv,x-dx*w,z-dz*w,off);b=front(bv,x+dx*w,z+dz*w,off)
        if a is None or b is None:continue
        A.append(a);C.append(b)
    return grid([A,[(p+q)/2+np.array([0,-off*.4,0]) for p,q in zip(A,C)],C],m,thick,1)
def buttons(bv,B,m,z0=-.075,z1=-.4,n=5,x=0,r=.0052):
    for z in np.linspace(z0,z1,n):
        p=front(bv,x,B.nk[2]+z,.003)
        if p is not None:bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=.003,vertices=20,location=p,rotation=(math.pi/2,0,0));bpy.context.object.data.materials.append(m)
# แว่น: r ขนาดเลนส์ sq ความเหลี่ยม th หนากรอบ
def glasses(B,color='#14161a',r=.0215,sq=2.4,th=.0011,asp=.86,kind='gloss',y=-.022,z=-.002,lens=True):
    m=mat(color,kind,var=0);from blib import tube;S=B.loc(np.array([e[0] for e in B.eye]));ex=abs(S[:,0]).mean()+.001
    for s in(-1,1):
        L=[]
        for a in np.linspace(0,2*math.pi,40,endpoint=False):
            c,q=math.cos(a),math.sin(a);L.append((s*ex+math.copysign(abs(c)**(2/sq),c)*r,y+.004*(c*s*.5+.5)**2,z+math.copysign(abs(q)**(2/sq),q)*r*asp))
        tube([tuple(B.at(p)) for p in L],th,m,True)
        tube([tuple(B.at(p)) for p in((s*(ex+r),y+.003,z+.004),(s*(ex+r+.012),y+.012,z+.005),(s*.078,.05,z+.004),(s*.078,.088,z+.002))],th*.9,m)
        if lens:
            g=mat('#dfeaf5','glass',var=0);g.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value=.10;mesh('lens',np.array([B.at(p) for p in L]),[list(range(40))],g,sub=0,smooth=False)
    tube([tuple(B.at((x,y-.002-.0015*(1-(x/.009)**2),z+.004+.002*(1-(x/.009)**2)))) for x in np.linspace(-(ex-r),ex-r,9)],th,m)
# ---------- กล้อง แสง ภาพ ----------
def studio(B,key=1,rim='#6f92ff',warm='#ffc08a',flip=1,dist=None,dz=0,exposure=.1):
    s=bpy.context.scene;dist=dist or(1.46 if B.sex=='m' else 1.3);s.view_settings.exposure=exposure;cd=bpy.data.cameras.new('c');cd.lens=112;o=bpy.data.objects.new('c',cd);s.collection.objects.link(o);h=B.pt('joint-neck')+np.array([0,0,.135]);t=Vector((0,0,h[2]-.068+dz));o.location=t+Vector((0,-dist,.02));o.rotation_euler=(t-o.location).to_track_quat('-Z','Y').to_euler();s.camera=o
    x,y,z=0,-.1,h[2];f=flip
    lamp(x-.75*f,y-.75,z+.42,26*key,warm,.22,'AREA',look=(x,y,z-.05));lamp(x+.85*f,y+.42,z+.32,34,rim,.3,'AREA',look=(x,y,z-.05));lamp(x-.75*f,y+.6,z+.4,13,warm,.25,'AREA',look=(x,y,z));lamp(x+.45*f,y-1.3,z-.05,7*key,'#cfd6ff',.8,'AREA',look=(x,y,z-.05))
def shoot(name,size=N,ss=1.5):
    s=bpy.context.scene;s.render.film_transparent=True;s.render.resolution_x=s.render.resolution_y=int(size*ss);f=f'{OUT}/_{name}.png';s.render.filepath=f;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';bpy.ops.render.render(write_still=True);return f
